// Xoriguer Factures — arrencada i interfície.
import { $, T_, esc, avis, llegeix, desa, dialeg, confirma, progres, mida, euros, dataDia, iso, deIso, espera } from './util.js';
import { ESC, NATIU, PLATAFORMA, P, obreExtern, triaFitxers, desaCarpeta, desaFitxer, comparteix, potCompartir } from './plataforma.js';
import * as Compte from './compte.js';
import * as Graph from './graph.js';
import * as Demo from './demo.js';
import { cerca, combina, analitza, ordena, marcaRepetides, aLlista, nomFinal, clausDe, enviable } from './cerca.js';
import * as Env from './enviament.js';
import * as Visor from './visor.js';
import { imatgesAPdf } from './tiquets.js';
import * as Rec from './recordatori.js';
import { GUIA } from './guia.js';

export const VERSIO = '1.3.0';
const URL_VERSIONS = 'https://xoriguer.dev/versions/factures/versio.json';
const WEB = 'https://xoriguer.dev/xoriguer-factures/';

// ---------- preferències ----------
const PREFS = {
  gestorNom: '', gestorCorreu: '', copiaMeu: true, nomPropi: '', nifPropi: '',
  assumpte: '', cos: '', llindarZip: 8, maxCorreu: 18, sempreZip: false, resum: 'xlsx', patroNom: '{data}_{emissor}_{numero}',
  confianca: [], exclosos: [], nomsRemitents: {}, paraules: [], brossa: true, paperera: false, enllacos: true,
  recordatori: true, diesAbans: 7,
};
const prefs = () => ({ ...PREFS, ...llegeix('prefs', {}) });
const desaPrefs = (canvis) => desa('prefs', { ...llegeix('prefs', {}), ...canvis });
const plantilla = () => { const p = prefs(); const d = Env.plantillaDefecte(); return { assumpte: p.assumpte || d.assumpte, cos: p.cos || d.cos }; };

// ---------- estat ----------
const S = { demo: false, items: [], enllacos: [], pest: 'factura', filtre: '', desde: '', fins: '', aturat: false };
/** Font de la cerca: tots els comptes connectats. */
const font = () => (S.demo ? Demo : combina(Compte.tots().map((c) => ({ compte: c, font: Graph.font(c.id) }))));
/** Compte des d'on s'envia (id opcional) i la seva font. */
const dadesCompte = (id) => (S.demo ? Demo.compte : Compte.dades(id));
const fontEnvia = (id) => (S.demo ? Demo : Graph.font(id || Compte.dades()?.id));
const diversos = () => !S.demo && Compte.tots().length > 1;

// ---------- sessió desada (si Android tanca l'app mentre es baixa una factura amb enllaç, no es perd res) ----------
let dbP = null;
function db() {
  dbP ||= new Promise((res, rej) => { const r = indexedDB.open('xoriguer-factures', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return dbP;
}
async function kv(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => { const t = d.transaction('kv', mode); const r = fn(t.objectStore('kv')); t.oncomplete = () => res(r?.result); t.onerror = () => rej(t.error); });
}
let tDesa = 0;
function desaSessio() {
  clearTimeout(tDesa);
  tDesa = setTimeout(() => kv('readwrite', (s) => s.put({ demo: S.demo, desde: S.desde, fins: S.fins, items: S.items, enllacos: S.enllacos, t: Date.now() }, 'sessio')).catch((e) => console.warn('sessió', e)), 400);
}
const llegeixSessio = () => kv('readonly', (s) => s.get('sessio')).catch(() => null);
const esborraSessio = () => kv('readwrite', (s) => s.delete('sessio')).catch(() => {});

// ---------- idioma ----------
function aplicaIdioma() {
  const l = window.I18N.posa(llegeix('idioma', ''));
  document.documentElement.lang = l;
  window.I18N.tradueix(document.body);
  $('marca-sub').textContent = T_('FACTURES');
}

// ---------- compte ----------
function pintaCompte() {
  const l = S.demo ? [{ id: 'demo', ...Demo.compte }] : Compte.tots();
  pintaUltim(); avisEncavalcat($('avis-dates'));
  $('compte-fora').hidden = l.length > 0; $('compte-dins').hidden = !l.length;
  $('compte-demo').hidden = !S.demo;
  $('b-afegeix-compte').hidden = S.demo;
  $('comptes-nota').hidden = l.length < 2;
  const ul = $('comptes-llista'); ul.innerHTML = '';
  for (const [k, c] of l.entries()) {
    const li = document.createElement('li'); li.className = 'compte';
    li.innerHTML = `<span class="avatar" data-no-t>${esc((c.nom || c.correu || '?').trim().charAt(0).toUpperCase())}</span>
      <div class="compte-txt" data-no-t><b>${esc(c.nom || c.correu || T_('Compte de Microsoft'))}</b><small>${esc(c.nom ? c.correu : '')}</small>${l.length > 1 && k === 0 ? `<small class="envia-des">${esc(T_("S'envia des d'aquest"))}</small>` : ''}</div>
      <button class="discret" type="button" title="${esc(S.demo ? T_('Surt del mode de prova') : T_('Tanca la sessió'))}"><svg class="ic"><use href="#i-sortir"/></svg> <span class="amaga-mobil">${esc(S.demo ? T_('Surt del mode de prova') : T_('Tanca la sessió'))}</span></button>`;
    li.querySelector('button').onclick = () => surt(c);
    ul.appendChild(li);
  }
}
async function login() {
  try {
    progres.obre(T_('Inici de sessió'), T_("S'obre la pàgina de Microsoft. Accepta els permisos i torna aquí."));
    const abans = Compte.tots().length;
    const c = await Compte.iniciaSessio();
    progres.tanca();
    if (S.demo) { S.demo = false; buidaResultats(); }
    pintaCompte();
    if (abans && Compte.tots().length === abans) avis(T_('{c} ja hi era: sessió renovada.', { c: c?.correu || '' }));
    else avis(T_('Sessió iniciada: {c}', { c: c?.correu || '' }));
  } catch (e) {
    progres.tanca();
    if (e.codi === 'sense-client') return guiaRegistre();
    if (e.codi !== 'cancel·lat') dialeg({ titol: T_("No s'ha pogut iniciar la sessió"), html: `<p class="err">${esc(e.message)}</p>` });
    else avis(e.message);
  }
}
async function surt(c) {
  if (S.demo) { S.demo = false; buidaResultats(); pintaCompte(); return; }
  if (!(await confirma(T_('Tanca la sessió de {c}', { c: c?.correu || '' }), T_("L'app deixarà de poder llegir aquest correu fins que tornis a iniciar la sessió. Si vols retirar-li el permís del tot, fes-ho a account.live.com › Privadesa › Aplicacions."), T_('Tanca la sessió')))) return;
  await Compte.tancaSessio(c?.id);
  if (!Compte.connectat()) buidaResultats();
  pintaCompte();
}
function modeDemo() { S.demo = true; buidaResultats(); pintaCompte(); avis(T_('Mode de prova: dades inventades.')); }

/** Quan encara no hi ha l'identificador de l'app de Microsoft: explica com obtenir-lo (un sol cop) i deixa enganxar-lo. */
async function guiaRegistre() {
  const web = Compte.redirectWeb();
  const html = `<p>${T_("Per llegir el correu de Hotmail, Microsoft demana que l'app estigui registrada (és gratuït i només cal fer-ho un cop).")}</p>
  <ol class="passos-reg">
    <li>${T_('Entra a <a href="https://portal.azure.com" target="_blank" rel="noopener">portal.azure.com</a>. Un compte personal sol ja no pot registrar apps: si surt l\'error AADSTS16000, primer fes l\'alta gratuïta d\'Azure (et crea un directori; no es cobra res).')}</li>
    <li>${T_('Ves a <b>Aplicacions › Registres d\'aplicacions › Registre nou</b>. Nom: <b>Xoriguer Factures</b>. Tipus de compte: <b>Només comptes personals de Microsoft</b>.')}</li>
    <li>${T_('URI de redirecció: tria <b>Client públic/natiu (mòbil i escriptori)</b> i posa:')}<br><code class="copia" data-no-t>${Compte.REDIRECT_ESCRIPTORI}</code></li>
    <li>${T_('Un cop creada, a <b>Autenticació</b> afegeix també aquestes adreces:')}<br>
      ${T_('Mòbil i escriptori:')} <code class="copia" data-no-t>${Compte.REDIRECT_ANDROID}</code><br>
      ${T_('Aplicació d\'una sola pàgina (SPA):')} <code class="copia" data-no-t>${esc(web)}</code></li>
    <li>${T_('A <b>Permisos de l\'API</b> afegeix (Microsoft Graph, delegats): <b>Mail.ReadWrite</b>, <b>Mail.Send</b>, <b>User.Read</b> i <b>offline_access</b>.')}</li>
    <li>${T_('Copia l\'<b>Identificador de l\'aplicació (client)</b> i enganxa\'l aquí:')}</li>
  </ol>
  <label class="camp"><span>${T_("Identificador de l'aplicació")}</span><input id="rg-id" placeholder="00000000-0000-0000-0000-000000000000" value="${esc(llegeix('clientId', ''))}" autocomplete="off" spellcheck="false"></label>
  <p class="suau petit">${T_('Mentrestant pots provar l\'app amb dades d\'exemple.')}</p>`;
  const v = await dialeg({
    titol: T_('Connecta l\'app amb Microsoft'), html, ample: true,
    accions: [{ text: T_('Prova amb dades d\'exemple'), valor: 'demo' }, { text: T_('Desa i inicia la sessió'), valor: 'ok', primari: true }],
    enObrir: (cos) => cos.querySelectorAll('code.copia').forEach((c) => { c.title = T_('Copia'); c.onclick = () => navigator.clipboard?.writeText(c.textContent).then(() => avis(T_('Copiat.'))); }),
    valida: (val, cos) => {
      if (val !== 'ok') return true;
      const id = cos.querySelector('#rg-id').value.trim();
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) { avis(T_('Aquest identificador no té el format correcte.')); return false; }
      desa('clientId', id); return true;
    },
  });
  if (v === 'ok') login();
  if (v === 'demo') modeDemo();
}

// ---------- període ----------
function posaPeriode(desde, fins) {
  S.desde = desde; S.fins = fins;
  $('desde').value = desde; $('fins').value = fins;
  desa('periode', { desde, fins });
  marcaRapid();
  avisEncavalcat($('avis-dates'));
}
/** Dates dels botons ràpids → [desde, fins] en 'aaaa-mm-dd', o null. */
function rangRapid(k) {
  const a = new Date(); const y = a.getFullYear(); const m = a.getMonth(); const q = Math.floor(m / 3);
  if (k === 'ultim') {
    const h = Env.historial().filter((x) => !x.demo)[0] || Env.historial()[0];
    if (!h) return null;
    const d = deIso(h.fins); d.setDate(d.getDate() + 1);
    return [iso(d), iso(a)];
  }
  const r = {
    mes: [new Date(y, m, 1), new Date(y, m + 1, 0)],
    'mes-1': [new Date(y, m - 1, 1), new Date(y, m, 0)],
    tri: [new Date(y, q * 3, 1), new Date(y, q * 3 + 3, 0)],
    'tri-1': [new Date(y, q * 3 - 3, 1), new Date(y, q * 3, 0)],
    any: [new Date(y, 0, 1), new Date(y, 11, 31)],
    'any-1': [new Date(y - 1, 0, 1), new Date(y - 1, 11, 31)],
  }[k];
  return r ? [iso(r[0]), iso(r[1])] : null;
}
function rapid(k) { const r = rangRapid(k); if (r) posaPeriode(r[0], r[1]); }
function marcaRapid() {
  document.querySelectorAll('#rapids [data-rapid]').forEach((b) => {
    const r = rangRapid(b.dataset.rapid);
    b.classList.toggle('activa', !!r && r[0] === S.desde && r[1] === S.fins);
  });
  $('xip-ultim').hidden = !Env.historial().length;
}

// ---------- cerca ----------
async function busca() {
  if (!S.demo && !Compte.connectat()) { avis(T_('Primer inicia la sessió amb el teu correu.')); $('t-compte').scrollIntoView({ behavior: 'smooth' }); return; }
  const desde = $('desde').value; const fins = $('fins').value;
  if (!desde || !fins) { avis(T_('Tria les dues dates.')); return; }
  if (desde > fins) { avis(T_('La data d\'inici ha de ser abans de la final.')); return; }
  posaPeriode(desde, fins);
  const d0 = deIso(desde); const d1 = deIso(fins); d1.setDate(d1.getDate() + 1);
  S.aturat = false;
  progres.obre(T_('Cercant factures'), T_('Buscant correus amb adjunts…'));
  $('pr-atura').hidden = false;
  try {
    const r = await cerca({
      font: font(), desde: d0, fins: d1, prefs: prefs(), enviats: Env.enviats(),
      progres: (t, f) => { if (t) $('pr-text').textContent = t; if (f != null) progres.posa(f); },
      atura: () => S.aturat,
    });
    if (r.nifPropi && !prefs().nifPropi && !S.demo) desaPrefs({ nifPropi: r.nifPropi }); // el teu NIF, detectat sol
    S.items = r.items; S.enllacos = r.enllacos; S.pest = 'factura'; S.filtre = ''; $('filtre').value = '';
    progres.tanca();
    pintaResultats(); desaSessio();
    $('t-resultats').scrollIntoView({ behavior: 'smooth', block: 'start' });
    const n = comptes();
    let t = T_('{f} factures, {d} dubtoses i {e} amb enllaç.', { f: n.factura, d: n.dubte, e: n.enllac });
    if (r.errors) t += ' ' + T_("{n} PDF no s'han pogut baixar.", { n: r.errors });
    if (r.aturat) t = T_('Cerca aturada.') + ' ' + t;
    avis(t, 5000);
    if (r.errorsComptes?.length) {
      pintaCompte();
      dialeg({
        titol: T_("Algun compte no s'ha pogut mirar"),
        html: r.errorsComptes.map((x) => `<p class="avis-box"><b data-no-t>${esc(x.correu || '')}</b><br>${esc(x.e?.message || x.e)}</p>`).join('')
          + `<p class="suau petit">${T_("Les factures dels altres comptes sí que hi són. Torna a iniciar la sessió d'aquest compte i fes la cerca un altre cop.")}</p>`,
      });
    }
  } catch (e) {
    progres.tanca();
    if (e.codi === 'cal-iniciar') { pintaCompte(); avis(e.message, 5000); return; }
    dialeg({ titol: T_("No s'ha pogut fer la cerca"), html: `<p class="err">${esc(e.message || e)}</p>` });
  } finally { $('pr-atura').hidden = true; }
}
function buidaResultats() { S.items = []; S.enllacos = []; $('t-resultats').hidden = true; $('barra-accions').hidden = true; esborraSessio(); }

// ---------- llista ----------
const llistaDe = (p) => (p === 'enllac' ? S.enllacos.filter((e) => !e.amagat) : S.items.filter((i) => i.tipus === p));
function comptes() { return { factura: llistaDe('factura').length, dubte: llistaDe('dubte').length, enllac: llistaDe('enllac').length, no: llistaDe('no').length }; }
const seleccionades = () => S.items.filter((i) => i.sel && enviable(i) && i.tipus !== 'enllac');

const NOTES = {
  factura: () => '',
  dubte: () => T_("Poden ser factures o no: obre-les i marca les que vulguis enviar. Si una sí que ho és, al menú ⋯ pots dir que aquell remitent sempre envia factures."),
  enllac: () => T_("Aquests correus diuen que tens una factura però no porten el PDF: s'ha de baixar de la web de l'empresa. Obre el correu, baixa-la i afegeix-la amb «Ja la tinc»."),
  no: () => T_("PDF que no semblen factures (catàlegs, entrades, pressupostos…). Si n'hi ha cap que ho sigui, mou-la a Factures."),
};
const filtra = (l) => {
  const q = S.filtre.trim().toLowerCase(); if (!q) return l;
  return l.filter((i) => [i.camps?.emissor, i.camps?.numero, i.camps?.nif, i.nom, i.msg?.assumpte, i.msg?.de?.adreca, i.camps?.total != null ? euros(i.camps.total) : '', i.camps?.total != null ? String(i.camps.total) : '']
    .some((s) => String(s || '').toLowerCase().includes(q)));
};

function pintaResultats() {
  const hi = S.items.length || S.enllacos.length;
  $('t-resultats').hidden = !hi && !S.desde;
  if (!S.desde) return;
  $('t-resultats').hidden = false;
  $('res-periode').textContent = Env.textPeriode(S.desde, S.fins);
  avisEncavalcat($('avis-encavalcat'));
  const n = comptes();
  document.querySelectorAll('#pestanyes [data-pest]').forEach((b) => { b.classList.toggle('activa', b.dataset.pest === S.pest); b.querySelector('.compta').textContent = n[b.dataset.pest]; });
  $('nota-pest').textContent = NOTES[S.pest]();
  const l = filtra(llistaDe(S.pest));
  const ul = $('llista'); ul.innerHTML = '';
  for (const it of l) ul.appendChild(S.pest === 'enllac' ? filaEnllac(it) : fila(it));
  $('buit').hidden = l.length > 0;
  $('buit').textContent = S.filtre ? T_('Cap resultat amb aquest filtre.') : S.pest === 'factura' ? T_("No s'ha trobat cap factura en aquestes dates. Mira les altres pestanyes o prova un període més llarg.") : T_('No n\'hi ha cap.');
  const selT = $('sel-totes'); const ambDades = l.filter((i) => enviable(i));
  selT.parentElement.hidden = S.pest === 'enllac' || !ambDades.length;
  selT.checked = ambDades.length > 0 && ambDades.every((i) => i.sel);
  selT.indeterminate = !selT.checked && ambDades.some((i) => i.sel);
  pintaResum(); pintaBarra();
}

function pintaResum() {
  const s = seleccionades();
  const total = s.reduce((a, i) => a + (+i.camps?.total || 0), 0);
  const pes = s.reduce((a, i) => a + i.mida, 0);
  const sense = s.filter((i) => i.camps?.total == null).length;
  $('resum').innerHTML = `<div><b data-no-t>${s.length}</b><small>${esc(T_('per enviar'))}</small></div>
    <div><b data-no-t>${esc(euros(total))}</b><small>${esc(sense ? T_('total ({n} sense import)', { n: sense }) : T_('total'))}</small></div>
    <div><b data-no-t>${esc(mida(pes))}</b><small>${esc(pes > prefs().llindarZip * 1048576 ? T_("s'enviaran en ZIP") : T_('en PDF'))}</small></div>`;
}
function pintaBarra() {
  const s = seleccionades();
  const hi = S.items.length > 0;
  $('barra-accions').hidden = !hi;
  $('ba-n').textContent = T_('{n} seleccionades', { n: s.length });
  $('ba-detall').textContent = `${mida(s.reduce((a, i) => a + i.mida, 0))} · ${euros(s.reduce((a, i) => a + (+i.camps?.total || 0), 0))}`;
  $('b-envia').disabled = !s.length; $('b-desa').disabled = !s.length;
}

function etiquetes(it) {
  const e = [];
  if (it.confianca) e.push(['bona', T_('Remitent de confiança')]);
  if (it.origen === 'tiquet') e.push(['bona', T_('Tiquet fotografiat')]);
  if (it.origen === 'manual') e.push(['bona', T_('Afegida a mà')]);
  if (it.jaEnviat) e.push([it.forca ? 'alerta' : 'mala', T_('Ja enviada el {d} ({p})', { d: dataDia(it.jaEnviat.t), p: it.jaEnviat.periode || '' })]);
  if (it.duplicat) e.push([it.forca ? 'alerta' : 'mala', T_('Repetida: ja és a la llista')]);
  if (it.forca) e.push(['alerta', T_('Es tornarà a enviar')]);
  if (it.protegida) e.push(['mala', T_('Amb contrasenya: el gestor no la podrà obrir')]);
  if (it.malmes) e.push(['mala', T_('PDF malmès')]);
  if (it.senseText) e.push(['', T_('Escanejada (sense text)')]);
  if (it.tipus !== 'no' && !it.protegida && !it.senseText && it.camps?.total == null) e.push(['', T_('Sense import')]);
  return e.map(([c, t]) => `<span class="et ${c}">${esc(t)}</span>`).join('');
}
function fila(it) {
  const li = document.createElement('li');
  li.className = 'fact' + (it.sel ? '' : ' desmarcada');
  const c = it.camps || {};
  const l2 = [c.data ? dataDia(c.data) : '', c.numero ? T_('Núm. {n}', { n: c.numero }) : '', it.nom, mida(it.mida)].filter(Boolean).join(' · ');
  const bloc = !enviable(it);
  li.innerHTML = `<input type="checkbox" ${it.sel && !bloc ? 'checked' : ''} ${bloc ? `disabled title="${esc(T_('No es pot tornar a enviar. Al menú ⋯ pots forçar-ho.'))}"` : ''} aria-label="${esc(T_('Envia aquesta'))}">
    <button class="fact-ico" type="button" title="${esc(T_('Mira-la'))}"><span>PDF</span></button>
    <div class="fact-cos" data-no-t>
      <div class="fact-l1"><b>${esc(c.emissor || it.nom)}</b><span class="import">${c.total != null ? esc(euros(c.total)) : ''}</span></div>
      <div class="fact-l2">${esc(l2)}</div>
      ${it.msg ? `<div class="fact-l2">${esc(T_('Correu: {a}', { a: it.msg.assumpte || '—' }))}</div>` : ''}
      ${it.msg?.compte && diversos() ? `<div class="fact-l2 compte-de">${esc(T_('Compte: {c}', { c: it.msg.compte }))}</div>` : ''}
      <div class="etiquetes">${etiquetes(it)}</div>
    </div>
    <div class="fact-acc">
      <button class="ic-boto no-mobil" type="button" data-a="veu" title="${esc(T_('Mira-la'))}"><svg class="ic"><use href="#i-ull"/></svg></button>
      <button class="ic-boto no-mobil" type="button" data-a="edita" title="${esc(T_('Corregeix les dades'))}"><svg class="ic"><use href="#i-llapis"/></svg></button>
      <button class="ic-boto" type="button" data-a="menu" title="${esc(T_('Més'))}"><svg class="ic"><use href="#i-mes"/></svg></button>
    </div>`;
  li.querySelector('input').onchange = (e) => { it.sel = e.target.checked; li.classList.toggle('desmarcada', !it.sel); pintaResultats(); desaSessio(); };
  li.querySelector('.fact-ico').onclick = () => Visor.mostra(it.dades, c.emissor || it.nom);
  li.querySelector('[data-a=veu]').onclick = () => Visor.mostra(it.dades, c.emissor || it.nom);
  li.querySelector('[data-a=edita]').onclick = () => edita(it);
  li.querySelector('.fact-cos').onclick = () => edita(it);
  li.querySelector('[data-a=menu]').onclick = (e) => menuFila(it, e.currentTarget);
  return li;
}
function filaEnllac(it) {
  const li = document.createElement('li'); li.className = 'fact';
  li.innerHTML = `<button class="fact-ico enllac" type="button" title="${esc(T_('Obre el correu'))}"><svg class="ic"><use href="#i-enllac"/></svg></button>
    <div class="fact-cos" data-no-t>
      <div class="fact-l1"><b>${esc(it.camps.emissor)}</b></div>
      <div class="fact-l2">${esc(dataDia(it.msg.data))} · ${esc(it.msg.assumpte)}</div>
      ${it.msg?.compte && diversos() ? `<div class="fact-l2 compte-de">${esc(T_('Compte: {c}', { c: it.msg.compte }))}</div>` : ''}
      <div class="fact-l2">${esc(it.msg.previ)}</div>
    </div>
    <div class="fact-acc">
      <button type="button" data-a="tinc" title="${esc(T_("Ja l'he baixada: afegeix-ne el PDF"))}"><svg class="ic"><use href="#i-mes1"/></svg> <span class="amaga-mobil">${esc(T_('Ja la tinc'))}</span></button>
      <button class="ic-boto" type="button" data-a="amaga" title="${esc(T_('Amaga'))}"><svg class="ic"><use href="#i-tanca"/></svg></button>
    </div>`;
  const obre = () => { if (S.demo) avis(T_('Mode de prova: obriria el correu a Outlook.')); else obreExtern(it.msg.webLink || 'https://outlook.live.com/mail/'); };
  li.querySelector('.fact-ico').onclick = obre;
  li.querySelector('[data-a=tinc]').onclick = () => afegeixPdf(it);
  li.querySelector('[data-a=amaga]').onclick = () => { it.amagat = true; pintaResultats(); desaSessio(); };
  return li;
}

function tancaMenus() { document.querySelectorAll('.menu-flotant').forEach((m) => m.remove()); }
function menuFila(it, boto) {
  tancaMenus();
  const m = document.createElement('div'); m.className = 'menu-flotant';
  const adr = it.msg?.de?.adreca;
  const op = [['llapis', T_('Corregeix les dades'), () => edita(it)]];
  if (adr && !aLlista(adr, prefs().confianca)) op.push(['estrella', T_('{a} sempre envia factures', { a: adr }), () => confianca(it, true)]);
  if (adr && aLlista(adr, prefs().confianca)) op.push(['estrella', T_('Treu {a} dels de confiança', { a: adr }), () => confianca(it, false)]);
  if (adr) op.push(['prohibit', T_('No vull res de {a}', { a: adr }), () => exclou(it)]);
  if ((it.jaEnviat || it.duplicat) && !it.forca) op.push(['envia', T_('Torna-la a enviar igualment'), () => forca(it, true)]);
  if (it.forca) op.push(['prohibit', T_('No la tornis a enviar'), () => forca(it, false)]);
  for (const [t, txt] of [['factura', T_('Mou a Factures')], ['dubte', T_('Mou a Dubtoses')], ['no', T_('Mou a Altres PDF')]]) if (it.tipus !== t) op.push(['full', txt, () => { it.tipus = t; it.sel = t === 'factura' && enviable(it); pintaResultats(); desaSessio(); }]);
  if (it.msg?.webLink) op.push(['sobre', T_('Obre el correu'), () => (S.demo ? avis(T_('Mode de prova: obriria el correu a Outlook.')) : obreExtern(it.msg.webLink))]);
  op.push(['baixa', T_('Desa només aquesta'), () => desaFitxer(it.dades, nomFinal(it, prefs().patroNom), 'application/pdf')]);
  if (potCompartir()) op.push(['envia', T_('Comparteix…'), () => comparteix([{ nom: nomFinal(it, prefs().patroNom), dades: it.dades, tipus: 'application/pdf' }]).catch((e) => avis(String(e.message || e)))]);
  if (it.origen !== 'correu') op.push(['paperera', T_('Treu de la llista'), () => { S.items = S.items.filter((x) => x !== it); marcaRepetides(S.items, Env.enviats()); pintaResultats(); desaSessio(); }]);
  for (const [ic, txt, fn] of op) {
    const b = document.createElement('button'); b.type = 'button';
    b.innerHTML = `<svg class="ic"><use href="#i-${ic}"/></svg><span data-no-t>${esc(txt)}</span>`;
    b.onclick = () => { tancaMenus(); fn(); };
    m.appendChild(b);
  }
  document.body.appendChild(m);
  const r = boto.getBoundingClientRect(); const mr = m.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(innerWidth - mr.width - 8, r.right - mr.width)) + 'px';
  m.style.top = (r.bottom + mr.height + 8 > innerHeight ? Math.max(8, r.top - mr.height - 4) : r.bottom + 4) + 'px';
}
async function forca(it, si) {
  if (si) {
    const qu = it.jaEnviat ? T_('Aquesta factura ja es va enviar el {d} ({p}).', { d: dataDia(it.jaEnviat.t), p: esc(it.jaEnviat.periode || '') }) : T_('Aquesta factura ja és a la llista (és repetida).');
    if (!(await confirma(T_('Tornar-la a enviar?'), qu + ' ' + T_("Si l'envies, el gestor la rebrà dues vegades. Fes-ho només si te l'ha demanat."), T_('Envia-la igualment')))) return;
  }
  it.forca = si; it.sel = si;
  pintaResultats(); desaSessio();
}
function confianca(it, si) {
  const adr = it.msg.de.adreca; const p = prefs();
  const l = (p.confianca || []).filter((x) => x.toLowerCase() !== adr);
  if (si) l.push(adr);
  desaPrefs({ confianca: l });
  for (const x of S.items) if (x.msg?.de?.adreca === adr) { x.confianca = si; if (si && x.tipus !== 'factura') { x.tipus = 'factura'; x.sel = enviable(x); } }
  pintaResultats(); desaSessio();
  avis(si ? T_('A partir d\'ara, els PDF de {a} sempre compten com a factures.', { a: adr }) : T_('Fet.'));
}
async function exclou(it) {
  const adr = it.msg.de.adreca;
  if (!(await confirma(T_('Exclou el remitent'), T_('Els correus de {a} no es tornaran a mirar. Ho pots desfer a Opcions › Remitents.', { a: esc(adr) }), T_('Exclou')))) return;
  desaPrefs({ exclosos: [...(prefs().exclosos || []), adr], confianca: (prefs().confianca || []).filter((x) => x !== adr) });
  S.items = S.items.filter((x) => x.msg?.de?.adreca !== adr); S.enllacos = S.enllacos.filter((x) => x.msg?.de?.adreca !== adr);
  pintaResultats(); desaSessio();
}

async function edita(it) {
  const c = it.camps || {};
  const n = (x) => (x == null ? '' : String(x).replace('.', ','));
  const html = `<label class="camp"><span>${T_('Emissor')}</span><input id="e-emissor" value="${esc(c.emissor || '')}"></label>
    <div class="dues"><label class="camp"><span>${T_('Data de la factura')}</span><input id="e-data" type="date" value="${c.data ? iso(new Date(c.data)) : ''}"></label>
    <label class="camp"><span>${T_('Número')}</span><input id="e-numero" value="${esc(c.numero || '')}"></label></div>
    <div class="dues"><label class="camp"><span>${T_('NIF de l\'emissor')}</span><input id="e-nif" value="${esc(c.nif || '')}"></label>
    <label class="camp"><span>${T_('Total (€)')}</span><input id="e-total" inputmode="decimal" value="${n(c.total)}"></label></div>
    <div class="dues"><label class="camp"><span>${T_('Base (€)')}</span><input id="e-base" inputmode="decimal" value="${n(c.base)}"></label>
    <label class="camp"><span>${T_('IVA (€)')}</span><input id="e-iva" inputmode="decimal" value="${n(c.iva)}"></label></div>
    ${it.msg ? `<label class="check"><input type="checkbox" id="e-recorda" checked><span>${T_('Fes servir aquest nom per a totes les factures de {a}', { a: esc(it.msg.de.adreca) })}</span></label>` : ''}
    <p class="suau petit">${T_("Aquestes dades surten al full resum i al nom del fitxer. El PDF no es modifica.")}</p>`;
  const v = await dialeg({
    titol: T_('Dades de la factura'), html,
    accions: [{ text: T_('Mira el PDF'), valor: 'veu' }, { text: T_('Cancel·la'), valor: null }, { text: T_('Desa'), valor: 'ok', primari: true }],
    valida: (val, cos) => {
      if (val !== 'ok') return true;
      const num = (id) => { const s = cos.querySelector(id).value.trim(); if (!s) return null; const x = parseFloat(s.replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isNaN(x) ? null : x; };
      const d = cos.querySelector('#e-data').value;
      it.camps = { ...c, emissor: cos.querySelector('#e-emissor').value.trim(), data: d ? deIso(d) : c.data, numero: cos.querySelector('#e-numero').value.trim(), nif: cos.querySelector('#e-nif').value.trim().toUpperCase(), total: num('#e-total'), base: num('#e-base'), iva: num('#e-iva') };
      if (it.msg && cos.querySelector('#e-recorda')?.checked) {
        const noms = { ...(prefs().nomsRemitents || {}), [it.msg.de.adreca]: it.camps.emissor };
        desaPrefs({ nomsRemitents: noms });
        for (const x of [...S.items, ...S.enllacos]) if (x.msg?.de?.adreca === it.msg.de.adreca) x.camps.emissor = it.camps.emissor;
      }
      return true;
    },
  });
  if (v === 'veu') { await Visor.mostra(it.dades, c.emissor || it.nom); return; }
  if (v === 'ok') { ordena(S.items); marcaRepetides(S.items, Env.enviats()); pintaResultats(); desaSessio(); }
}

// ---------- afegir a mà ----------
async function afegeixPdf(deEnllac = null) {
  const fs = await triaFitxers({ accept: 'application/pdf,.pdf' });
  if (!fs.length) return;
  progres.obre(T_('Afegint'), '');
  try {
    for (const f of fs) {
      const it = await analitza({ dades: f.dades, nom: f.nom, msg: deEnllac?.msg || null, origen: 'manual', prefs: prefs(), camps: deEnllac ? { emissor: deEnllac.camps.emissor } : undefined });
      S.items.push(it);
    }
    if (deEnllac) deEnllac.amagat = true;
  } finally { progres.tanca(); }
  ordena(S.items); marcaRepetides(S.items, Env.enviats());
  S.pest = 'factura'; pintaResultats(); desaSessio();
  avis(T_('Afegides: {n}.', { n: fs.length }));
}
async function tiquet() {
  const fs = await triaFitxers({ accept: 'image/*', multiples: true, captura: NATIU });
  if (!fs.length) return;
  const html = `<p class="suau petit">${T_('{n} fotos → un PDF. Omple el que sàpigues (ho pots canviar després).', { n: fs.length })}</p>
    <label class="camp"><span>${T_('Botiga o empresa')}</span><input id="t-emissor"></label>
    <div class="dues"><label class="camp"><span>${T_('Data')}</span><input id="t-data" type="date" value="${iso(new Date())}"></label>
    <label class="camp"><span>${T_('Total (€)')}</span><input id="t-total" inputmode="decimal"></label></div>`;
  let camps = null;
  const v = await dialeg({
    titol: T_('Tiquet de paper'), html, accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Afegeix'), valor: 'ok', primari: true }],
    valida: (val, cos) => {
      const t = cos.querySelector('#t-total').value.trim();
      camps = { emissor: cos.querySelector('#t-emissor').value.trim() || T_('Tiquet'), data: deIso(cos.querySelector('#t-data').value || iso(new Date())), total: t ? parseFloat(t.replace(',', '.')) : null };
      return true;
    },
  });
  if (v !== 'ok') return;
  progres.obre(T_('Fent el PDF del tiquet'), '');
  try {
    const dades = await imatgesAPdf(fs);
    const it = await analitza({ dades, nom: `${T_('Tiquet')}_${camps.emissor}.pdf`, origen: 'tiquet', prefs: prefs(), camps });
    it.camps = { ...it.camps, ...camps };
    S.items.push(it); ordena(S.items); marcaRepetides(S.items, Env.enviats());
  } catch (e) { avis(T_("No s'ha pogut fer el PDF: {e}", { e: e.message || e })); } finally { progres.tanca(); }
  S.pest = 'factura'; pintaResultats(); desaSessio();
}

// ---------- desar ----------
async function desaLocal() {
  const s = seleccionades(); if (!s.length) return;
  const p = prefs();
  const fitxers = s.map((it) => ({ nom: nomFinal(it, p.patroNom), dades: it.dades }));
  const vistos = new Map();
  for (const f of fitxers) { const k = f.nom.toLowerCase(); const n = (vistos.get(k) || 0) + 1; vistos.set(k, n); if (n > 1) f.nom = f.nom.replace(/\.pdf$/i, ` (${n}).pdf`); }
  progres.obre(T_('Desant'), '');
  try {
    const pla = await Env.prepara(s, { desde: S.desde, fins: S.fins, prefs: { ...p, sempreZip: false, llindarZip: 1e6 } });
    if (pla.resum) fitxers.push({ nom: pla.resum.nom, dades: pla.resum.dades });
    const et = Env.etiquetaPeriode(S.desde, S.fins);
    const on = await desaCarpeta(et, fitxers, `${T_('Factures')}_${et}.zip`);
    progres.tanca();
    if (!on) return;
    const acc = [{ text: T_("D'acord"), valor: 'ok', primari: true }];
    if (ESC?.obreCarpeta) acc.unshift({ text: T_('Obre la carpeta'), valor: 'carpeta' });
    if (NATIU) acc.unshift({ text: T_('Comparteix'), valor: 'comparteix' });
    const v = await dialeg({ titol: T_('Desades'), html: `<p>${T_('{n} fitxers desats a:', { n: fitxers.length })}</p><p><code class="copia" data-no-t>${esc(on)}</code></p>`, accions: acc });
    if (v === 'carpeta') ESC.obreCarpeta(on);
    if (v === 'comparteix') comparteix(fitxers.map((f) => ({ ...f, tipus: /\.pdf$/i.test(f.nom) ? 'application/pdf' : 'application/octet-stream' }))).catch((e) => avis(String(e.message || e)));
  } catch (e) { progres.tanca(); dialeg({ titol: T_("No s'ha pogut desar"), html: `<p class="err">${esc(e.message || e)}</p>` }); }
}

// ---------- enviar ----------
async function enviaGestor() {
  const s = seleccionades(); if (!s.length) return;
  const p = prefs(); let compte = dadesCompte();
  progres.obre(T_('Preparant l\'enviament'), '');
  let pla;
  try { pla = await Env.prepara(s, { desde: S.desde, fins: S.fins, prefs: p }); } catch (e) { progres.tanca(); avis(String(e.message || e)); return; }
  progres.tanca();
  const pl = plantilla();
  const vars = Env.variables(s, { desde: S.desde, fins: S.fins, prefs: p, compte });
  const desc = Env.descriuPla(pla);
  const comMode = pla.mode === 'pdf'
    ? T_('Com a PDF adjunts: {n} fitxers, {m}.', { n: pla.correus[0].fitxers.length, m: mida(pla.total) })
    : pla.correus.length === 1 ? T_('Ocupen {m} (més de {l} MB): aniran dins d\'un ZIP.', { m: mida(pla.total), l: p.llindarZip })
      : T_('Ocupen {m}: aniran en {n} ZIP, un per correu (el màxim per correu és {x} MB).', { m: mida(pla.total), n: pla.correus.length, x: p.maxCorreu });
  const avisos = [];
  const prot = s.filter((i) => i.protegida).length; if (prot) avisos.push(T_('{n} PDF tenen contrasenya: digues-li al gestor quina és.', { n: prot }));
  const sense = s.filter((i) => i.camps?.total == null).length; if (sense) avisos.push(T_("{n} factures no tenen l'import detectat (al full resum sortiran en blanc).", { n: sense }));
  const dub = s.filter((i) => i.tipus !== 'factura').length; if (dub) avisos.push(T_('Hi ha {n} PDF marcats que no semblaven factures.', { n: dub }));
  const forcades = s.filter((i) => i.forca).length; if (forcades) avisos.push(T_('{n} factures ja enviades o repetides es tornaran a enviar perquè ho has demanat.', { n: forcades }));
  if (pla.massaGrans?.length) avisos.push(T_('Algun PDF sol ja passa del màxim per correu: potser Hotmail no el deixarà enviar ({f}).', { f: pla.massaGrans.join(', ') }));

  const triaDes = diversos() ? `<label class="camp"><span>${T_("Envia'l des de")}</span><select id="v-des" data-no-t>${Compte.tots().map((c) => `<option value="${esc(c.id)}">${esc(c.nom ? `${c.nom} <${c.correu}>` : c.correu)}</option>`).join('')}</select></label>` : '';
  const html = `${triaDes}<label class="camp"><span>${T_('Per a (correu del gestor)')}</span><input id="v-a" type="email" multiple value="${esc(p.gestorCorreu)}" placeholder="gestor@exemple.com" autocomplete="email"></label>
    <div class="dues"><label class="camp"><span>${T_('Nom del gestor')}</span><input id="v-gnom" value="${esc(p.gestorNom)}" placeholder="${esc(T_('Opcional'))}"></label>
    <label class="camp"><span>${T_('El teu nom (signatura)')}</span><input id="v-nom" value="${esc(p.nomPropi || compte?.nom || '')}"></label></div>
    <label class="check"><input type="checkbox" id="v-copia" ${p.copiaMeu ? 'checked' : ''}><span>${T_("Envia'm una còpia a {c}", { c: `<span id="v-copia-a" data-no-t>${esc(compte?.correu || '')}</span>` })}</span></label>
    <label class="camp"><span>${T_('Assumpte')}</span><input id="v-ass" value="${esc(pl.assumpte)}"></label>
    <label class="camp"><span>${T_('Text del correu')}</span><textarea id="v-cos" rows="8">${esc(pl.cos)}</textarea></label>
    <div class="vars" data-no-t>${Env.VARIABLES.map((x) => `<button type="button" data-var="${x}">${x}</button>`).join('')}</div>
    <details><summary class="petit suau">${T_('Vista prèvia del text')}</summary><div class="paquets"><li id="v-previ" style="white-space:pre-wrap" data-no-t></li></div></details>
    <label class="check"><input type="checkbox" id="v-desa" checked><span>${T_('Recorda aquest text per a la propera vegada')}</span></label>
    <h3>${T_('Com s\'enviarà')}</h3>
    <p class="petit">${esc(comMode)}${pla.resum ? ' ' + esc(T_('Amb el full resum ({f}).', { f: pla.resum.nom })) : ''}</p>
    <ul class="paquets" data-no-t>${desc.map((d) => `<li><b>${esc(d.titol)}</b> · ${esc(d.mida)}<br><small>${esc(d.detall)}</small></li>`).join('')}</ul>
    ${avisos.map((a) => `<p class="avis-box">${esc(a)}</p>`).join('')}
    ${S.demo ? `<p class="avis-box">${T_("Mode de prova: no s'enviarà res de veritat.")}</p>` : ''}`;
  let dades = null;
  const v = await dialeg({
    titol: T_('Envia {n} factures al gestor', { n: s.length }), html, ample: true,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Envia'), valor: 'ok', primari: true }],
    enObrir: (cos) => {
      const ta = cos.querySelector('#v-cos'); const ass = cos.querySelector('#v-ass');
      const previ = () => {
        const vv = { ...vars, gestor: cos.querySelector('#v-gnom').value.trim() || T_('gestor'), nom: cos.querySelector('#v-nom').value.trim() };
        cos.querySelector('#v-previ').textContent = Env.omple(ass.value, vv) + '\n\n' + Env.omple(ta.value, vv);
      };
      let ultim = ta;
      [ta, ass].forEach((x) => x.addEventListener('focus', () => { ultim = x; }));
      cos.querySelectorAll('[data-var]').forEach((b) => { b.onclick = () => { const x = ultim; const i = x.selectionStart ?? x.value.length; x.value = x.value.slice(0, i) + b.dataset.var + x.value.slice(x.selectionEnd ?? i); x.focus(); previ(); }; });
      cos.addEventListener('input', previ); previ();
      const des = cos.querySelector('#v-des');
      if (des) des.onchange = () => { const c = Compte.dades(des.value); cos.querySelector('#v-copia-a').textContent = c?.correu || ''; };
      if (!p.gestorCorreu) setTimeout(() => cos.querySelector('#v-a').focus(), 50);
    },
    valida: (val, cos) => {
      if (val !== 'ok') return true;
      const a = Env.adreces(cos.querySelector('#v-a').value);
      if (!a.length) { avis(T_('Escriu el correu del gestor.')); cos.querySelector('#v-a').focus(); return false; }
      const gnom = cos.querySelector('#v-gnom').value.trim(); const nom = cos.querySelector('#v-nom').value.trim();
      const copia = cos.querySelector('#v-copia').checked;
      const assT = cos.querySelector('#v-ass').value; const cosT = cos.querySelector('#v-cos').value;
      const canvis = { gestorCorreu: a.join(', '), gestorNom: gnom, nomPropi: nom, copiaMeu: copia };
      if (cos.querySelector('#v-desa').checked) Object.assign(canvis, { assumpte: assT === Env.plantillaDefecte().assumpte ? '' : assT, cos: cosT === Env.plantillaDefecte().cos ? '' : cosT });
      desaPrefs(canvis);
      const des = cos.querySelector('#v-des');
      if (des) { Compte.posaPrincipal(des.value); compte = Compte.dades(des.value); }
      const vv = { ...vars, gestor: gnom || T_('gestor'), nom };
      dades = { a, cc: copia && compte?.correu ? [compte.correu] : [], assumpte: Env.omple(assT, vv), cos: Env.omple(cosT, vv) };
      return true;
    },
  });
  if (v !== 'ok' || !dades) return;
  progres.obre(T_('Enviant al gestor'), '');
  try {
    await Env.envia(fontEnvia(compte?.id), pla, dades, (f, t) => { progres.posa(f, t); });
    progres.tanca();
    const total = s.reduce((a, i) => a + (+i.camps?.total || 0), 0);
    Env.registra({ desde: S.desde, fins: S.fins, periode: Env.textPeriode(S.desde, S.fins), n: s.length, total, a: dades.a, mode: pla.mode, correus: pla.correus.length, hashos: s.map((i) => i.hash), claus: s.flatMap(clausDe), proveidors: Env.perProveidor(s), demo: S.demo });
    marcaRepetides(S.items, Env.enviats());
    for (const i of s) { i.forca = false; i.sel = false; }
    pintaResultats(); desaSessio(); marcaRapid(); pintaBanner(); pintaCompte();
    await dialeg({
      titol: S.demo ? T_('Enviament simulat') : T_('Enviat!'),
      html: `<p class="ok-box">${esc(T_('{n} factures enviades a {a} en {c} correu(s).', { n: s.length, a: dades.a.join(', '), c: pla.correus.length }))}</p>
        <p class="suau petit">${esc(S.demo ? T_("Mode de prova: no s'ha enviat res de veritat.") : T_("En tens una còpia a «Elements enviats» del teu correu. La propera vegada, el botó «Des de l'últim enviament» continua on ho has deixat."))}</p>`,
    });
  } catch (e) {
    progres.tanca();
    pintaCompte();
    dialeg({ titol: T_("No s'ha pogut enviar"), html: `<p class="err">${esc(e.message || e)}</p><p class="suau petit">${T_('Si se n\'ha enviat alguna part, la trobaràs a «Elements enviats».')}</p>` });
  }
}

// ---------- historial ----------
async function historial() {
  const h = Env.historial();
  const html = h.length ? `<table class="taula-hist"><tr><th>${T_('Data')}</th><th>${T_('Període')}</th><th>${T_('Factures')}</th><th>${T_('Per a')}</th></tr>
    ${h.map((x) => `<tr><td data-no-t>${esc(dataDia(x.t))}</td><td data-no-t>${esc(textDates(x.desde, x.fins))}<br><small>${esc(x.periode)}</small>${x.demo ? ` <span class="et">${esc(T_('prova'))}</span>` : ''}</td>
      <td data-no-t>${x.n} · ${esc(euros(x.total))}${llistaProveidors(x.proveidors, 6)}<small>${esc(x.mode === 'zip' ? 'ZIP' : 'PDF')}${x.correus > 1 ? ' · ' + x.correus + ' ' + esc(T_('correus')) : ''}</small></td><td data-no-t>${esc((x.a || []).join(', '))}</td></tr>`).join('')}</table>`
    : `<p class="suau">${T_('Encara no has enviat cap factura des d\'aquesta app.')}</p>`;
  const v = await dialeg({ titol: T_('Enviaments fets'), html, ample: true, accions: h.length ? [{ text: T_("Esborra l'historial"), valor: 'esborra', perill: true }, { text: T_('Tanca'), valor: 'ok', primari: true }] : undefined });
  if (v === 'esborra' && (await confirma(T_("Esborra l'historial"), T_("Es perdrà la llista d'enviaments i l'app ja no sabrà quines factures has enviat abans."), T_('Esborra'), true))) {
    desa('historial', []); marcaRepetides(S.items, new Map()); pintaResultats(); marcaRapid(); pintaBanner(); pintaUltim(); avisEncavalcat($('avis-dates'));
  }
}

// ---------- últim enviament ----------
const textDates = (d, f) => T_('del {a} al {b}', { a: dataDia(deIso(d)), b: dataDia(deIso(f)) });
function llistaProveidors(pr, max = 99) {
  if (!pr?.length) return '';
  const fac = (n) => (n === 1 ? T_('1 factura') : T_('{n} factures', { n }));
  const mes = pr.length > max ? `<li><span class="suau">${esc(T_('i {n} més', { n: pr.length - max }))}</span></li>` : '';
  return `<ul class="proveidors" data-no-t>${pr.slice(0, max).map(([nom, n]) => `<li><span>${esc(nom)}</span><b>${esc(fac(n))}</b></li>`).join('')}${mes}</ul>`;
}
function pintaUltim() {
  const u = Env.ultim(S.demo);
  $('t-ultim').hidden = !u;
  if (!u) return;
  const etiq = Env.textPeriode(u.desde, u.fins); const dates = textDates(u.desde, u.fins);
  const seg = deIso(u.fins); seg.setDate(seg.getDate() + 1);
  $('ultim-cos').innerHTML = `<p class="ultim-periode" data-no-t><b>${esc(dates)}</b>${etiq !== dates ? ` <small>(${esc(etiq)})</small>` : ''}</p>
    <p class="ultim-xifres" data-no-t>${esc(u.n === 1 ? T_('1 factura') : T_('{n} factures', { n: u.n }))} · ${esc(euros(u.total))} · ${esc(T_('enviat el {d} a {a}', { d: dataDia(u.t), a: (u.a || []).join(', ') }))}</p>
    ${llistaProveidors(u.proveidors, 8)}
    <div class="ultim-seg"><span data-no-t>${esc(T_('El proper enviament hauria de començar el {d}.', { d: dataDia(seg) }))}</span><button type="button" id="b-continua">${esc(T_("Continua des d'aquí"))}</button></div>
    ${S.demo ? `<p class="suau petit">${esc(T_('(enviament de prova)'))}</p>` : ''}`;
  $('b-continua').onclick = () => { rapid('ultim'); $('t-periode').scrollIntoView({ behavior: 'smooth' }); };
}
/** Avís si les dates triades coincideixen amb un enviament anterior. */
function avisEncavalcat(el) {
  const enc = S.desde && S.fins ? Env.encavalcats(S.desde, S.fins, S.demo) : [];
  el.hidden = !enc.length;
  if (!enc.length) return;
  el.innerHTML = esc(T_('Atenció: aquestes dates coincideixen amb enviaments anteriors:')) + '<br>'
    + enc.slice(0, 3).map((h) => '• ' + esc(T_('{dates}: {n} factures, enviades el {d}', { dates: textDates(h.desde, h.fins), n: h.n, d: dataDia(h.t) }))).join('<br>')
    + '<br>' + esc(T_("Les factures que ja s'hi van enviar surten bloquejades i no es tornaran a enviar."));
}

// ---------- banner del trimestre ----------
function pintaBanner() {
  const a = Rec.avisActual(prefs(), Env.historial().filter((h) => !h.demo));
  const b = $('banner'); b.hidden = !a;
  if (!a) return;
  b.innerHTML = `<svg class="ic"><use href="#i-campana"/></svg><span data-no-t>${esc(a.text)}</span><button type="button" class="primari">${esc(T_('Prepara-les'))}</button>`;
  b.querySelector('button').onclick = () => { posaPeriode(a.desde, a.fins); $('t-periode').scrollIntoView({ behavior: 'smooth' }); };
}

// ---------- opcions ----------
const PATRONS = ['{data}_{emissor}_{numero}', '{data}_{emissor}_{total}', '{emissor}_{numero}', '{data}_{original}', '{original}'];
async function opcions() {
  const p = prefs(); const pl = plantilla();
  const llistaHtml = (id, l) => `<ul class="llista-edit" id="${id}" data-no-t>${(l || []).map((x) => `<li><span>${esc(x)}</span><button type="button" class="ic-boto" data-treu="${esc(x)}"><svg class="ic"><use href="#i-tanca"/></svg></button></li>`).join('') || `<li><span class="suau">${esc(T_('Cap'))}</span></li>`}</ul>`;
  const html = `<div class="opcions">
    <h3>${T_('Gestor')}</h3>
    <div class="dues"><label class="camp"><span>${T_('Nom del gestor')}</span><input id="o-gnom" value="${esc(p.gestorNom)}"></label>
    <label class="camp"><span>${T_('Correu del gestor')}</span><input id="o-gcorreu" type="email" multiple value="${esc(p.gestorCorreu)}" placeholder="gestor@exemple.com"></label></div>
    <div class="dues"><label class="camp"><span>${T_('El teu nom (signatura)')}</span><input id="o-nom" value="${esc(p.nomPropi)}"></label>
    <label class="camp"><span>${T_('El teu NIF (per no confondre\'l amb el de l\'emissor)')}</span><input id="o-nif" value="${esc(p.nifPropi)}"></label></div>
    <label class="check"><input type="checkbox" id="o-copia" ${p.copiaMeu ? 'checked' : ''}><span>${T_("Envia'm sempre una còpia")}</span></label>

    <h3>${T_('Text del correu')}</h3>
    <label class="camp"><span>${T_('Assumpte')}</span><input id="o-ass" value="${esc(pl.assumpte)}"></label>
    <label class="camp"><span>${T_('Text')}</span><textarea id="o-cos">${esc(pl.cos)}</textarea></label>
    <div class="vars" data-no-t>${Env.VARIABLES.map((x) => `<button type="button" data-var="${x}">${x}</button>`).join('')}</div>
    <p class="suau petit">${T_('{periode} les dates · {nombre} quantes factures · {total} la suma · {llista} una línia per factura · {gestor} i {nom} els noms · {data} avui.')}</p>
    <button type="button" id="o-restableix" class="discret">${T_('Torna al text original')}</button>

    <h3>${T_('Fitxers')}</h3>
    <div class="dues"><label class="camp"><span>${T_('Fes un ZIP si passen de (MB)')}</span><input id="o-llindar" type="number" min="1" max="30" step="1" value="${p.llindarZip}"></label>
    <label class="camp"><span>${T_('Màxim per correu (MB)')}</span><input id="o-max" type="number" min="3" max="30" step="1" value="${p.maxCorreu}"></label></div>
    <label class="check"><input type="checkbox" id="o-semprezip" ${p.sempreZip ? 'checked' : ''}><span>${T_('Envia-les sempre en un ZIP')}</span></label>
    <div class="dues"><label class="camp"><span>${T_('Full resum per al gestor')}</span><select id="o-resum"><option value="xlsx">Excel (.xlsx)</option><option value="csv">CSV</option><option value="">${T_('Cap')}</option></select></label>
    <label class="camp"><span>${T_('Nom dels fitxers')}</span><select id="o-patro" data-no-t>${PATRONS.map((x) => `<option value="${x}">${esc(x.replace('{data}', '2026-10-05').replace('{emissor}', 'Endesa').replace('{numero}', 'F1234').replace('{total}', '78,45€').replace('{original}', 'factura_luz'))}.pdf</option>`).join('')}</select></label></div>

    <h3>${T_('Cerca')}</h3>
    <label class="check"><input type="checkbox" id="o-brossa" ${p.brossa ? 'checked' : ''}><span>${T_('Mira també el correu brossa')}</span></label>
    <label class="check"><input type="checkbox" id="o-paperera" ${p.paperera ? 'checked' : ''}><span>${T_('Mira també la paperera')}</span></label>
    <label class="check"><input type="checkbox" id="o-enllacos" ${p.enllacos ? 'checked' : ''}><span>${T_('Busca els avisos de factures que només porten un enllaç')}</span></label>
    <label class="camp"><span>${T_('Paraules extra per trobar avisos (separades per comes)')}</span><input id="o-paraules" value="${esc((p.paraules || []).join(', '))}" placeholder="quota, liquidació"></label>

    <h3>${T_('Remitents')}</h3>
    <p class="suau petit">${T_('De confiança: els seus PDF sempre compten com a factures. Exclosos: no es miren mai. Pots posar una adreça o un domini (endesa.es).')}</p>
    <b class="petit">${T_('De confiança')}</b>${llistaHtml('o-conf', p.confianca)}
    <div class="fila"><input id="o-conf-nou" class="camp-text" style="flex:1" placeholder="factures@empresa.com"><button type="button" id="o-conf-afeg">${T_('Afegeix')}</button></div>
    <b class="petit">${T_('Exclosos')}</b>${llistaHtml('o-exc', p.exclosos)}
    <div class="fila"><input id="o-exc-nou" class="camp-text" style="flex:1" placeholder="news@botiga.com"><button type="button" id="o-exc-afeg">${T_('Afegeix')}</button></div>

    <h3>${T_('Recordatori trimestral')}</h3>
    <label class="check"><input type="checkbox" id="o-rec" ${p.recordatori ? 'checked' : ''}><span>${T_("Avisa'm abans de cada termini (20 d'abril, 20 de juliol, 20 d'octubre i 30 de gener)")}</span></label>
    <label class="camp"><span>${T_('Quants dies abans')}</span><input id="o-dies" type="number" min="1" max="30" value="${p.diesAbans}"></label>

    <h3>${T_('Idioma')}</h3>
    <label class="camp"><select id="o-idioma"><option value="">${T_('El del sistema')}</option><option value="ca">Català</option><option value="es">Español</option><option value="fr">Français</option><option value="en">English</option></select></label>

    <h3>${T_('Connexió amb Microsoft')}</h3>
    <label class="camp"><span>${T_("Identificador de l'aplicació")}</span><input id="o-client" value="${esc(llegeix('clientId', ''))}" placeholder="${esc(Compte.CLIENT_ID_DEFECTE || '00000000-0000-0000-0000-000000000000')}" spellcheck="false"></label>
    <label class="camp"><span>${T_('Comptes')}</span><select id="o-inquili"><option value="consumers">${T_('Personals (Hotmail, Outlook.com)')}</option><option value="common">${T_('Personals i de feina o escola')}</option></select></label>
    <button type="button" id="o-guia-reg" class="destacat"><svg class="ic"><use href="#i-ajuda"/></svg> ${T_('Com es registra l\'app a Microsoft')}</button>

    <h3>${T_('Actualitzacions')}</h3>
    <p class="suau petit" data-no-t>Xoriguer Factures ${VERSIO} · ${esc(nomPlataforma())}</p>
    <button type="button" id="o-busca"><svg class="ic"><use href="#i-actualitza"/></svg> ${T_('Busca actualitzacions')}</button>
    <p id="op-versio-res" class="petit" style="min-height:1.2em"></p>

    <h3>${T_('Quant a')}</h3>
    <p class="suau petit">${T_("Gratuït i sense anuncis. L'app parla directament amb Microsoft: les factures no passen per cap altre servidor.")} © Xoriguer · <a href="${WEB}" target="_blank" rel="noopener">xoriguer.dev</a><br>
    ${T_('Fet amb')} <a href="vendor/pdfjs/LICENSE.txt" target="_blank">pdf.js</a> (Apache 2.0) ${T_('i')} <a href="vendor/pdf-lib-LICENSE.txt" target="_blank">pdf-lib</a> (MIT).</p>
    <button type="button" id="o-esborra" class="perill">${T_("Esborra totes les dades de l'app")}</button>
  </div>`;
  const llistes = { conf: [...(p.confianca || [])], exc: [...(p.exclosos || [])] };
  const v = await dialeg({
    titol: T_('Opcions'), html, ample: true,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_('Desa'), valor: 'ok', primari: true }],
    enObrir: (cos) => {
      const q = (s) => cos.querySelector(s);
      q('#o-resum').value = p.resum || ''; q('#o-patro').value = PATRONS.includes(p.patroNom) ? p.patroNom : PATRONS[0];
      q('#o-idioma').value = llegeix('idioma', ''); q('#o-inquili').value = llegeix('inquili', 'consumers');
      let ultim = q('#o-cos');
      [q('#o-cos'), q('#o-ass')].forEach((x) => x.addEventListener('focus', () => { ultim = x; }));
      cos.querySelectorAll('[data-var]').forEach((b) => { b.onclick = () => { const x = ultim; const i = x.selectionStart ?? x.value.length; x.value = x.value.slice(0, i) + b.dataset.var + x.value.slice(x.selectionEnd ?? i); x.focus(); }; });
      q('#o-restableix').onclick = () => { const d = Env.plantillaDefecte(); q('#o-ass').value = d.assumpte; q('#o-cos').value = d.cos; };
      const pintaLl = (k, id) => {
        const ul = q('#' + id);
        ul.innerHTML = llistes[k].map((x) => `<li><span>${esc(x)}</span><button type="button" class="ic-boto" data-treu="${esc(x)}"><svg class="ic"><use href="#i-tanca"/></svg></button></li>`).join('') || `<li><span class="suau">${esc(T_('Cap'))}</span></li>`;
        ul.querySelectorAll('[data-treu]').forEach((b) => { b.onclick = () => { llistes[k] = llistes[k].filter((x) => x !== b.dataset.treu); pintaLl(k, id); }; });
      };
      pintaLl('conf', 'o-conf'); pintaLl('exc', 'o-exc');
      for (const [k, id] of [['conf', 'o-conf'], ['exc', 'o-exc']]) {
        const afeg = () => { const inp = q(`#${id}-nou`); const x = inp.value.trim().toLowerCase(); if (x && !llistes[k].includes(x)) llistes[k].push(x); inp.value = ''; pintaLl(k, id); };
        q(`#${id}-afeg`).onclick = afeg; q(`#${id}-nou`).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); afeg(); } };
      }
      q('#o-busca').onclick = () => buscaActualitzacio(true);
      q('#o-guia-reg').onclick = () => { $('dlg').close(); setTimeout(guiaRegistre, 60); };
      q('#o-esborra').onclick = async () => {
        if (!(await confirma(T_('Esborra-ho tot'), T_("S'esborraran les opcions, l'historial, la sessió i la llista actual d'aquest aparell."), T_('Esborra'), true))) return;
        await Compte.tancaSessio(); await esborraSessio();
        Object.keys(localStorage).filter((k) => k.startsWith('xf.')).forEach((k) => localStorage.removeItem(k));
        location.reload();
      };
    },
    valida: (val, cos) => {
      if (val !== 'ok') return true;
      const q = (s) => cos.querySelector(s);
      const correus = Env.adreces(q('#o-gcorreu').value);
      if (q('#o-gcorreu').value.trim() && !correus.length) { avis(T_('El correu del gestor no és correcte.')); return false; }
      const id = q('#o-client').value.trim();
      if (id && !/^[0-9a-f-]{36}$/i.test(id)) { avis(T_('Aquest identificador no té el format correcte.')); return false; }
      const d = Env.plantillaDefecte();
      desaPrefs({
        gestorNom: q('#o-gnom').value.trim(), gestorCorreu: correus.join(', '), nomPropi: q('#o-nom').value.trim(), nifPropi: q('#o-nif').value.trim().toUpperCase(), copiaMeu: q('#o-copia').checked,
        assumpte: q('#o-ass').value === d.assumpte ? '' : q('#o-ass').value, cos: q('#o-cos').value === d.cos ? '' : q('#o-cos').value,
        llindarZip: Math.max(1, Math.min(30, +q('#o-llindar').value || 8)), maxCorreu: Math.max(3, Math.min(30, +q('#o-max').value || 18)), sempreZip: q('#o-semprezip').checked,
        resum: q('#o-resum').value, patroNom: q('#o-patro').value,
        brossa: q('#o-brossa').checked, paperera: q('#o-paperera').checked, enllacos: q('#o-enllacos').checked,
        paraules: q('#o-paraules').value.split(',').map((x) => x.trim()).filter(Boolean),
        confianca: llistes.conf, exclosos: llistes.exc, recordatori: q('#o-rec').checked, diesAbans: Math.max(1, Math.min(30, +q('#o-dies').value || 7)),
      });
      const idAbans = llegeix('clientId', ''); const inqAbans = llegeix('inquili', 'consumers');
      desa('clientId', id); desa('inquili', q('#o-inquili').value);
      if ((id !== idAbans || q('#o-inquili').value !== inqAbans) && Compte.connectat()) Compte.tancaSessio().then(pintaCompte);
      const l = q('#o-idioma').value;
      if (l !== llegeix('idioma', '')) { desa('idioma', l); setTimeout(() => location.reload(), 50); }
      return true;
    },
  });
  if (v === 'ok') { Rec.programa(prefs()); pintaBanner(); pintaResultats(); avis(T_('Opcions desades.')); }
}
function nomPlataforma() {
  return { windows: 'Windows', linux: 'Linux', mac: 'macOS', android: 'Android', ios: 'iOS', web: T_('web') }[PLATAFORMA] || PLATAFORMA;
}

async function guia() {
  const seccions = GUIA[window.I18N.llengua] || GUIA.ca;
  const html = `<div class="guia" data-no-t>${seccions.map(([t, c], k) => `<details ${k === 0 ? 'open' : ''}><summary>${t}</summary>${c}</details>`).join('')}</div>`;
  await dialeg({ titol: T_("Guia d'ús"), html, ample: true, accions: [{ text: T_('Tanca'), valor: 'ok', primari: true }] });
}

// ---------- actualitzacions ----------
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
  if (!manual && Date.now() - llegeix('ultimaComprovacio', 0) < 20 * 3600e3) return;
  desa('ultimaComprovacio', Date.now());
  diu(T_('Comprovant…'));
  try {
    const txt = ESC ? await ESC.busca(URL_VERSIONS) : await (await fetch(URL_VERSIONS, { cache: 'no-store' })).text();
    const j = JSON.parse(txt);
    const enllac = NATIU ? j.apk : PLATAFORMA === 'linux' ? (j.linux || j.url) : PLATAFORMA === 'mac' ? (j.mac || WEB) : j.url;
    if (!j.versio || !versioMesNova(j.versio, VERSIO) || !enllac) { diu(T_('Ja tens la darrera versió ({v}).', { v: VERSIO })); return; }
    if (!manual && llegeix('versioTancada', '') === j.versio) return;
    const v = await dialeg({
      titol: T_('Hi ha una versió nova'),
      html: `<p>${T_('Hi ha la versió {v} de Xoriguer Factures (tu tens la {a}).', { v: esc(j.versio), a: VERSIO })}</p><p class="suau petit">${T_('Baixa-la i instal·la-la per sobre: no es perd res.')}</p>`,
      accions: [{ text: T_('Més tard'), valor: 'tard' }, { text: T_('Baixa la versió nova'), valor: 'ok', primari: true }],
    });
    if (v === 'ok') obreExtern(enllac); else desa('versioTancada', j.versio);
    diu(T_('Hi ha la versió {v}.', { v: j.versio }));
  } catch { diu(T_("No s'ha pogut comprovar. Tens connexió a Internet?")); }
}

// ---------- lligams ----------
function lliga() {
  $('b-login').onclick = login; $('b-demo').onclick = modeDemo; $('b-afegeix-compte').onclick = login;
  $('b-historial').onclick = historial; $('b-ultim-tots').onclick = historial; $('b-guia').onclick = guia; $('b-opcions').onclick = opcions;
  document.querySelectorAll('#rapids [data-rapid]').forEach((b) => { b.onclick = () => rapid(b.dataset.rapid); });
  $('desde').onchange = () => posaPeriode($('desde').value, $('fins').value);
  $('fins').onchange = () => posaPeriode($('desde').value, $('fins').value);
  $('b-cerca').onclick = busca;
  $('pr-atura').onclick = () => { S.aturat = true; $('pr-text').textContent = T_('Aturant…'); };
  document.querySelectorAll('#pestanyes [data-pest]').forEach((b) => { b.onclick = () => { S.pest = b.dataset.pest; pintaResultats(); }; });
  $('filtre').oninput = (e) => { S.filtre = e.target.value; pintaResultats(); };
  $('sel-totes').onchange = (e) => { for (const i of filtra(llistaDe(S.pest))) if (enviable(i)) i.sel = e.target.checked; pintaResultats(); desaSessio(); };
  $('b-afegeix').onclick = () => afegeixPdf(); $('b-tiquet').onclick = tiquet;
  $('b-desa').onclick = desaLocal; $('b-envia').onclick = enviaGestor;
  document.addEventListener('click', (e) => { if (!e.target.closest('.menu-flotant, [data-a=menu]')) tancaMenus(); });
  window.addEventListener('scroll', tancaMenus, { passive: true });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tancaMenus(); });
  Visor.lliga();
}

function integraSistema() {
  if (NATIU) {
    P.App.addListener('backButton', () => {
      if (document.querySelector('.menu-flotant')) { tancaMenus(); return; }
      const d = [...document.querySelectorAll('dialog[open]')].pop();
      if (d && d.id !== 'dlg-progres') { d.close(); return; }
      if (d) return;
      P.App.exitApp();
    });
    P.LocalNotifications?.addListener('localNotificationActionPerformed', (a) => {
      const x = a?.notification?.extra; if (x?.desde && x?.fins) posaPeriode(x.desde, x.fins);
    });
    P.App.addListener('resume', () => pintaBanner());
  }
  if (!ESC && !NATIU) {
    let prompt = null;
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; $('b-instal').hidden = false; });
    $('b-instal').onclick = async () => { if (!prompt) return; prompt.prompt(); await prompt.userChoice; prompt = null; $('b-instal').hidden = true; };
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

// ---------- arrencada ----------
async function arrenca() {
  aplicaIdioma();
  $('versio').textContent = `Xoriguer Factures ${VERSIO} · ${nomPlataforma()}`;
  lliga();
  integraSistema();
  await Compte.carrega();
  // web: tornada de l'inici de sessió de Microsoft
  try { if (await Compte.completaRetorn()) avis(T_('Sessió iniciada: {c}', { c: Compte.tots().at(-1)?.correu || '' })); } catch (e) { dialeg({ titol: T_("No s'ha pogut iniciar la sessió"), html: `<p class="err">${esc(e.message)}</p>` }); }
  const per = llegeix('periode', null);
  if (per?.desde && per?.fins) posaPeriode(per.desde, per.fins); else rapid('mes-1');
  // sessió anterior (llista de factures)
  const ses = await llegeixSessio();
  if (ses && Date.now() - ses.t < 7 * 864e5 && (ses.items?.length || ses.enllacos?.length) && (ses.demo || Compte.connectat())) {
    S.demo = !!ses.demo; S.items = ses.items || []; S.enllacos = ses.enllacos || [];
    posaPeriode(ses.desde, ses.fins);
    marcaRepetides(S.items, Env.enviats());
    pintaResultats();
  }
  pintaCompte(); pintaBanner();
  Rec.programa(prefs());
  window.XActualitza?.inicia({ app: 'factures', versio: VERSIO });
  setTimeout(() => buscaActualitzacio(false), 4000);
}
arrenca().catch((e) => { console.error(e); avis(String(e.message || e), 10000); });
window.__xf = { S, prefs, Env, busca, modeDemo, Compte, pintaCompte }; // per a les proves
