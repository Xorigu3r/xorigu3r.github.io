// Xoriguer Arxius — eines: allibera espai, duplicats, apps, carpeta segura, passar arxius a l'ordinador per wifi,
// rebre arxius d'altres apps i canviar el nom de molts arxius alhora.
import { T_, esc, mida, data, elements, ext, base, pare, uneix, tipus, nombre, vibra } from './util.js';
import { fs, NATIU, onEsdeveniment } from './fs.js';
import { avis, dialeg, confirma, pregunta, fulla, ambProgres, error } from './ui.js';
import * as V from './visors.js';
import {
  C, desa, E, T, vistaAra, ves, refresca, icona, llistaHTML, buit, carregant, observaMinis, relatiu, arrelInterna, nomUnitat,
  selecciona, surtSeleccio, esborraPerSempre, comparteix, canviaCamiFavorit, mostraRebuts, desaRebuts, icPetit, nomValid, anaInici,
  cancelatEnrere, oblidaMinisCaixa,
} from './app.js';

const I18N = window.I18N;

// ================================================================ 1. Allibera espai
const GRUPS = {
  wa_videos: { t: () => T_('Vídeos de WhatsApp'), d: () => T_('Vídeos que has rebut o enviat per WhatsApp.'), m: 'x.mp4', fotos: true },
  wa_imatges: { t: () => T_('Fotos de WhatsApp'), d: () => T_('Fotos i GIF que has rebut o enviat per WhatsApp.'), m: 'x.jpg', fotos: true },
  wa_veu: { t: () => T_('Notes de veu de WhatsApp'), d: () => T_('Àudios i notes de veu de WhatsApp.'), m: 'x.mp3' },
  telegram: { t: () => T_('Arxius de Telegram'), d: () => T_('Fotos, vídeos i documents que ha baixat Telegram.'), m: 'x.mp4' },
  apk_instal: { t: () => T_('Instal·ladors d\'apps que ja tens'), d: () => T_('Arxius APK d\'apps que ja estan instal·lades: ja no calen.'), m: 'x.apk', segur: true },
  apk: { t: () => T_('Altres instal·ladors (APK)'), d: () => T_('Arxius APK d\'apps que no tens instal·lades.'), m: 'x.apk' },
  captures: { t: () => T_('Captures de pantalla antigues'), d: () => T_('Captures de fa més d\'un mes.'), m: 'x.png', fotos: true },
  descarregues: { t: () => T_('Descàrregues antigues'), d: () => T_('Arxius de la carpeta Descàrregues de fa més de 3 mesos.'), m: 'x.pdf' },
  grans: { t: () => T_('Arxius molt grans'), d: () => T_('Arxius de més de 100 MB.'), m: 'x.zip' },
  buides: { t: () => T_('Carpetes buides'), d: () => T_('Carpetes que no tenen res a dins.'), m: 'x', dir: true, segur: true },
};
let netejaCau = null;
const arxiusGrup = (g) => g.arxius.filter((a) => !E.fora.has(a.cami));

async function pintaNeteja(ctx) {
  const { el, v, t, viu } = ctx;
  if (!v.fet || !netejaCau) {
    el.innerHTML = carregant(T_('Buscant què es pot esborrar…'), true);
    const treu = onEsdeveniment('progres', (p) => { if (p.op === 'neteja') { const x = el.querySelector('.carregant-text'); if (x) x.textContent = T_('Buscant què es pot esborrar… {n} arxius revisats', { n: nombre(p.fet) }); } });
    try { netejaCau = await fs.neteja(); } finally { treu(); }
    if (netejaCau.cancelat) { netejaCau = null; cancelatEnrere(ctx); return; }
    v.fet = true;
    if (!viu()) return;
  }
  t.llistat = [];
  const grups = netejaCau.grups.map((g) => { const l = arxiusGrup(g); return { ...g, l, mida: l.reduce((s, a) => s + (a.dir ? 0 : a.mida || 0), 0) }; })
    .filter((g) => g.l.length && GRUPS[g.id]);
  const total = grups.filter((g) => g.id !== 'grans').reduce((s, g) => s + g.mida, 0);
  el.innerHTML = grups.length ? `<div class="analisi-total"><b>${esc(mida(total))}</b><span class="suau petit">${esc(T_('que probablement pots alliberar'))}</span></div>
    <div class="seccio targetes">${grups.map((g) => {
      const G = GRUPS[g.id];
      const n = G.dir ? (g.l.length === 1 ? T_('1 carpeta') : T_('{n} carpetes', { n: nombre(g.l.length) })) : elements(g.l.length);
      return `<div class="targeta-neteja"><div class="tn-cap">${icona({ nom: G.m, dir: !!G.dir })}<div><b>${esc(G.t())}</b><div class="suau petit">${esc(G.d())}</div></div></div>
        <div class="tn-peu"><span><b>${esc(G.dir ? n : mida(g.mida))}</b>${G.dir ? '' : ` · ${esc(n)}`}</span><span class="espai"></span>
          <button type="button" data-accio="revisa" data-g="${g.id}">${esc(T_('Revisa'))}</button>
          ${g.id !== 'grans' ? `<button type="button" class="primari" data-accio="allibera" data-g="${g.id}">${esc(G.segur ? T_('Esborra-ho') : T_('Esborra-ho tot'))}</button>` : ''}</div></div>`;
    }).join('')}</div>
    <p class="suau petit seccio" style="text-align:center">${esc(T_('Toca «Revisa» per triar un per un què esborres.'))}</p>`
    : buit(T_('Ho tens tot net! No hi ha res que sobri.'), 'ok');
}
const accionsNeteja = {
  revisa: (b) => ves({ tipus: 'grup', id: b.dataset.g }),
  allibera: async (b) => {
    const g = netejaCau?.grups.find((x) => x.id === b.dataset.g); if (!g) return;
    const l = arxiusGrup(g), G = GRUPS[g.id];
    const quant = G.dir ? (l.length === 1 ? T_('1 carpeta') : T_('{n} carpetes', { n: nombre(l.length) })) : `${elements(l.length)} (${mida(l.reduce((s, a) => s + (a.mida || 0), 0))})`;
    if (!(await confirma(G.t(), T_("S'esborraran per sempre {n}. No es podran recuperar.", { n: esc(quant) }), T_('Esborra per sempre'), true))) return;
    await esborraPerSempre(l.map((a) => a.cami), { pregunta: false });
  },
};

async function pintaGrup({ el, v, t }) {
  const g = netejaCau?.grups.find((x) => x.id === v.id);
  if (!g) { el.innerHTML = buit(T_('Torna a «Allibera espai» per tornar a buscar.')); t.llistat = []; return; }
  const G = GRUPS[v.id];
  t.llistat = arxiusGrup(g);
  const m = t.llistat.reduce((s, a) => s + (a.mida || 0), 0);
  el.innerHTML = `<div class="info-fila"><span>${esc(elements(t.llistat.length))}${m ? ' · ' + esc(mida(m)) : ''}</span><span class="espai"></span>
    <button type="button" data-accio="seltot">${icPetit('tot')}${esc(T_('Selecciona-ho tot'))}</button></div>
    ${t.llistat.length ? llistaHTML(t.llistat, G.fotos ? { graella: true, fotos: true } : { cami: true, graella: false }, t) : buit(T_('Ja no en queda cap.'), 'ok')}`;
  observaMinis(el);
}

// ================================================================ 2. Duplicats
async function pintaDuplicats(ctx) {
  const { el, v, t, viu } = ctx;
  if (!v.res) {
    el.innerHTML = carregant(T_('Buscant arxius repetits…'), true);
    const treu = onEsdeveniment('progres', (p) => {
      if (p.op !== 'duplicats') return;
      const x = el.querySelector('.carregant-text');
      if (x) x.textContent = p.total ? T_('Comparant el contingut… {a} de {b}', { a: nombre(p.fet), b: nombre(p.total) }) : T_('Buscant arxius repetits…');
    });
    try { v.res = await fs.duplicats(v.cami); } finally { treu(); }
    if (v.res.cancelat) { v.res = null; cancelatEnrere(ctx); return; }
    if (!viu()) return;
  }
  const grups = v.res.grups.map((g) => g.arxius.filter((a) => !E.fora.has(a.cami))).filter((l) => l.length > 1);
  t.llistat = grups.flat();
  const sobra = grups.reduce((s, l) => s + l[0].mida * (l.length - 1), 0);
  if (!grups.length) { el.innerHTML = buit(T_('No hi ha cap arxiu repetit a «{c}».', { c: relatiu(v.cami) }), 'ok'); return; }
  let des = 0;
  el.innerHTML = `<div class="analisi-total"><b>${esc(mida(sobra))}</b><span class="suau petit">${esc(T_('en còpies que sobren ({n} grups)', { n: nombre(grups.length) }))}</span></div>
    <div class="seccio" style="text-align:center;margin-bottom:6px"><button type="button" class="primari" data-accio="selcopies">${icPetit('tot')}${esc(T_('Selecciona les còpies (en deixa una de cada)'))}</button></div>
    ${grups.map((l) => {
      const h = `<h3 class="seccio grup-dup">${esc(T_('{n} iguals', { n: l.length }))} · ${esc(mida(l[0].mida))}</h3>${llistaHTML(l, {
        graella: false, des,
        det: (a) => [a === l[0] ? T_('La més antiga') : '', relatiu(pare(a.cami)), data(a.mod)].filter(Boolean).join(' · '),
      }, t)}`;
      des += l.length;
      return h;
    }).join('')}`;
  observaMinis(el);
}
const accionsDup = {
  selcopies: () => {
    const v = vistaAra();
    const grups = v.res.grups.map((g) => g.arxius.filter((a) => !E.fora.has(a.cami))).filter((l) => l.length > 1);
    selecciona(grups.flatMap((l) => l.slice(1).map((a) => a.cami)));
    avis(T_('Seleccionades les còpies: en queda la més antiga de cada grup. Ara toca «Esborra».'), 3800);
  },
};

// ================================================================ 12-13. Apps
async function pintaApps({ el, v, t, viu }) {
  const r = await fs.apps(C.appsSistema);
  if (!viu()) return;
  const o = v.ordre || 'nom';
  let l = r.apps.map((a) => ({ ...a, cami: 'app:' + a.paquet, dir: false }));
  if (t.filtre) { const f = t.filtre.toLowerCase(); l = l.filter((a) => a.nom.toLowerCase().includes(f) || a.paquet.includes(f)); }
  l.sort((a, b) => (o === 'mida' ? b.mida - a.mida : o === 'data' ? b.instal - a.instal : a.nom.localeCompare(b.nom, I18N.llengua, { sensitivity: 'base' })));
  t.llistat = l;
  const total = l.reduce((s, a) => s + a.mida, 0);
  const noms = { nom: T_('Nom'), mida: T_('Mida'), data: T_('Instal·lació') };
  el.innerHTML = `<div class="info-fila"><span>${esc(T_('{n} apps', { n: nombre(l.length) }))} · ${esc(mida(total))}</span><span class="espai"></span>
    <button type="button" data-accio="ordreapps">${icPetit('ordena')}${esc(noms[o])}</button></div>
    ${l.length ? llistaHTML(l, { graella: false, icona: () => '<svg class="ti apk"><use href="#t-apk"/></svg>',
      det: (a) => [a.versio, mida(a.mida), T_('instal·lada el {d}', { d: data(a.instal) })].filter(Boolean).join(' · ') }, t) : buit(T_('No hi ha cap app.'))}
    <p class="suau petit seccio">${esc(T_("La mida és la de l'app; les dades i la memòria cau de cada app les veus a «Informació de l'app»."))}</p>`;
  observaMinis(el);
}
async function fullaApp(a) {
  const k = await fulla(`${a.nom} ${a.versio || ''}`, [
    { id: 'obre', text: T_("Obre l'app"), ic: 'obre' },
    { id: 'copia', text: T_('Fes-ne una còpia (APK)'), ic: 'desa' },
    { id: 'info', text: T_("Informació de l'app"), ic: 'info' }, '-',
    { id: 'desinstalla', text: T_('Desinstal·la'), ic: 'paperera', perill: true }]);
  if (k === 'obre') fs.obreApp(a.paquet).catch(error);
  else if (k === 'copia') copiaApps([a]);
  else if (k === 'info') fs.infoApp(a.paquet).catch(error);
  else if (k === 'desinstalla') fs.desinstalla(a.paquet).catch(error);
}
async function copiaApps(apps) {
  const desti = uneix(arrelInterna(), 'Xoriguer Arxius/Apps');
  try {
    const r = await ambProgres(T_('Copiant…'), () => fs.copiaApps(apps.map((a) => a.paquet), desti));
    surtSeleccio(false);
    if (r.cancelat) { avis(T_('Cancel·lat')); return; }
    const v = await dialeg({ titol: T_('Còpia feta'), html: `<p>${esc(T_('Les còpies són a «{c}». Les pots passar a un altre mòbil i instal·lar-les.', { c: relatiu(desti) }))}</p>
      ${apps.some((a) => a.splits) ? `<p class="suau petit">${esc(T_('Algunes apps venen en diverses peces i s\'han desat en un .apks: per instal·lar-les cal una app com SAI.'))}</p>` : ''}`,
    botons: [{ text: T_('Tanca'), valor: null, classe: 'discret' }, { text: T_('Obre la carpeta'), valor: 'obre', classe: 'primari' }] });
    if (v === 'obre') ves({ tipus: 'carpeta', cami: desti });
  } catch (e) { error(e); }
}

// ================================================================ 8. Carpeta segura
let caixaVaObrir = false;   // l'hem obert per afegir-hi arxius (es torna a tancar)

function demanaPinNou() {
  let a, b;
  return dialeg({
    titol: T_('Tria un PIN'),
    html: `<p>${esc(T_('Amb aquest PIN obriràs la carpeta segura. Mínim 4 xifres.'))}</p>
      <label class="camp"><span>${esc(T_('PIN'))}</span><input type="password" inputmode="numeric" id="pin1" autocomplete="off"></label>
      <label class="camp"><span>${esc(T_('Torna a escriure el PIN'))}</span><input type="password" inputmode="numeric" id="pin2" autocomplete="off"></label>
      <p class="avis-fort">${esc(T_("Si l'oblides, no hi ha manera de recuperar els arxius. Si desinstal·les l'app, també es perden: treu-los abans."))}</p>`,
    botons: [{ text: T_('Cancel·la'), valor: null, classe: 'discret' }, { text: T_("D'acord"), classe: 'primari', valor: () => {
      if (!/^\d{4,}$/.test(a.value)) { avis(T_('El PIN ha de tenir com a mínim 4 xifres.')); return undefined; }
      if (a.value !== b.value) { avis(T_('Els dos PIN no coincideixen.')); return undefined; }
      return a.value;
    } }],
    enObrir: (cos) => { a = cos.querySelector('#pin1'); b = cos.querySelector('#pin2'); setTimeout(() => a.focus(), 60); },
  });
}

async function creaCaixa() {
  const pin = await demanaPinNou();
  if (!pin) return false;
  try {
    const st = await fs.caixaCrea(pin);
    if (st.empremtaDisponible && await confirma(T_('Empremta'), esc(T_("Vols poder obrir la carpeta segura també amb l'empremta?")), T_('Sí, activa-la'))) await activaEmpremta();
    return true;
  } catch (e) { error(e); return false; }
}
const textosEmpremta = () => ({ titol: T_('Carpeta segura'), sub: T_("Posa el dit per obrir-la"), cancela: T_('Fes servir el PIN') });
async function activaEmpremta() {
  try { await fs.caixaActivaEmpremta(textosEmpremta()); avis(T_('Empremta activada')); return true; } catch (e) { if (e.code !== 'EMPREMTA_CANCELADA') error(e); return false; }
}
async function obreAmbEmpremta() {
  try { await fs.caixaObreEmpremta(textosEmpremta()); return true; } catch (e) { if (e.code !== 'EMPREMTA_CANCELADA') error(e); return false; }
}

/** Diàleg per obrir la caixa (des d'una altra pantalla). */
async function demanaObrir() {
  const st = await fs.caixaEstat();
  if (st.oberta) return true;
  if (st.empremta && await obreAmbEmpremta()) return true;
  for (let mala = false; ;) {
    const pin = await pregunta(T_('Carpeta segura'), '', { tipus: 'password', ok: T_('Obre'), etiqueta: T_('PIN'), text: mala ? esc(T_('PIN incorrecte.')) : '' });
    if (!pin) return false;
    try { await fs.caixaObre(pin); return true; } catch (e) { if (e.code === 'PIN_INCORRECTE') { vibra(80); mala = true; continue; } error(e); return false; }
  }
}

export async function aLaCaixa(sel) {
  let st = await fs.caixaEstat();
  if (!st.configurada) {
    if (!(await confirma(T_('Carpeta segura'), esc(T_('Encara no tens carpeta segura. La vols crear ara?')), T_('Crea-la')))) return;
    if (!(await creaCaixa())) return;
    st = await fs.caixaEstat();
  }
  const estavaOberta = st.oberta;
  if (!st.oberta && !(await demanaObrir())) return;
  const n = sel.length;
  const ok = await confirma(T_('Mou a la carpeta segura'), esc(n === 1
    ? T_("«{n}» es xifrarà i desapareixerà d'aquí: només el veuràs a la carpeta segura, amb el PIN.", { n: sel[0].nom })
    : T_("{n} es xifraran i desapareixeran d'aquí: només els veuràs a la carpeta segura, amb el PIN.", { n: elements(n) })), n === 1 ? T_('Mou-lo') : T_('Mou-los'));
  if (ok) {
    try {
      const r = await ambProgres(T_('Xifrant…'), () => fs.caixaAfegeix(sel.map((a) => a.cami)));
      sel.forEach((a) => E.fora.add(a.cami));
      surtSeleccio(false);
      avis(r.cancelat ? T_('Cancel·lat') : T_('A la carpeta segura: {n}', { n: elements(r.fets) }));
    } catch (e) { error(e); }
    refresca();
  }
  if (!estavaOberta && vistaAra().tipus !== 'caixa') tancaCaixa();
}

async function pintaCaixa({ el, v, t, viu }) {
  const st = await fs.caixaEstat();
  if (!viu()) return;
  t.llistat = [];
  if (!st.configurada) {
    el.innerHTML = `<div class="pantalla-eina"><div class="gran-ic"><svg class="ic"><use href="#i-cadenat"/></svg></div>
      <h2>${esc(T_('Carpeta segura'))}</h2>
      <p>${esc(T_('Guarda-hi fotos i documents privats: es xifren i només es poden veure amb el teu PIN (o la teva empremta).'))}</p>
      <ul class="suau petit"><li>${esc(T_("Cap altra app ni la galeria no els veuran."))}</li><li>${esc(T_("Si oblides el PIN, no es poden recuperar."))}</li>
        <li>${esc(T_("Es guarden dins de l'app: si la desinstal·les, es perden. Treu-los abans."))}</li></ul>
      <button type="button" class="primari gros" data-accio="caixacrea">${esc(T_('Crea la carpeta segura'))}</button></div>`;
    return;
  }
  if (!st.oberta) {
    el.innerHTML = `<div class="pantalla-eina"><div class="gran-ic"><svg class="ic"><use href="#i-cadenat"/></svg></div>
      <h2>${esc(T_('Carpeta segura'))}</h2>
      <label class="camp pin"><span>${esc(T_('Escriu el PIN'))}</span><input type="password" inputmode="numeric" id="caixa-pin" autocomplete="off"></label>
      <p class="avis-pin" id="caixa-err" hidden>${esc(T_('PIN incorrecte.'))}</p>
      <button type="button" class="primari gros" data-accio="caixaobre">${esc(T_('Obre'))}</button>
      ${st.empremta ? `<button type="button" data-accio="caixaempremta"><svg class="ic"><use href="#i-empremta"/></svg>${esc(T_("Obre amb l'empremta"))}</button>` : ''}</div>`;
    const inp = el.querySelector('#caixa-pin');
    inp.onkeydown = (e) => { if (e.key === 'Enter') accionsCaixa.caixaobre(); };
    if (st.empremta && !v.provat) { v.provat = true; if (await obreAmbEmpremta()) refresca({ nomesActiu: true }); else inp.focus(); } else setTimeout(() => inp.focus(), 80);
    return;
  }
  const r = await fs.caixaLlista();
  if (!viu()) return;
  t.llistat = r.arxius.map((a) => ({ ...a, caixa: true })).sort((a, b) => b.t - a.t);
  const m = t.llistat.reduce((s, a) => s + (a.mida || 0), 0);
  el.innerHTML = `<div class="franja-pap"><svg class="ic" style="width:18px;height:18px;vertical-align:-3px"><use href="#i-cadenat"/></svg> ${esc(T_("Oberta. Es tanca sola quan surts d'aquí o deixes l'app una estona."))}</div>
    ${t.llistat.length ? `<div class="info-fila"><span>${esc(elements(t.llistat.length))} · ${esc(mida(m))}</span></div>
    ${llistaHTML(t.llistat, { graella: false, det: (a) => [mida(a.mida), a.orig ? T_('De: {c}', { c: relatiu(a.orig) }) : ''].filter(Boolean).join(' · ') }, t)}`
    : buit(T_('Encara no hi ha res. Des de qualsevol carpeta, mantén premut un arxiu i tria Més → «Mou a la carpeta segura».'), 'cadenat')}`;
  observaMinis(el);
}
function tancaCaixa() { oblidaMinisCaixa(); return fs.caixaTanca(); }
const accionsCaixa = {
  caixacrea: async () => { if (await creaCaixa()) refresca({ nomesActiu: true }); },
  caixaobre: async () => {
    const inp = document.querySelector('#caixa-pin'); if (!inp) return;
    try { await fs.caixaObre(inp.value); refresca({ nomesActiu: true }); } catch (e) {
      if (e.code === 'PIN_INCORRECTE') { vibra(80); inp.value = ''; inp.focus(); const er = document.querySelector('#caixa-err'); if (er) er.hidden = false; } else error(e);
    }
  },
  caixaempremta: async () => { if (await obreAmbEmpremta()) refresca({ nomesActiu: true }); },
};
async function obreDeCaixa(a) {
  try {
    const f = await ambProgres(T_('Obrint…'), () => fs.caixaMostra(a.id), { cancelable: false });
    V.obre({ ...f, caixa: true }, [{ ...f, caixa: true }]);
  } catch (e) { error(e); }
}
async function treuDeCaixa(sel) {
  const orig = sel.every((a) => a.orig);
  const k = await fulla(sel.length === 1 ? sel[0].nom : elements(sel.length), [
    orig && { id: 'orig', text: T_("A la carpeta d'on venien"), ic: 'restaura' },
    { id: 'desc', text: T_('A Descàrregues'), ic: 'extreu' }]);
  if (!k) return;
  const grups = new Map();
  for (const a of sel) { const d = k === 'orig' ? a.orig : (E.descarregues || uneix(arrelInterna(), 'Download')); if (!grups.has(d)) grups.set(d, []); grups.get(d).push(a.id); }
  try {
    let n = 0;
    await ambProgres(T_('Desxifrant…'), async () => { for (const [d, ids] of grups) n += (await fs.caixaTreu(ids, d)).fets; });
    avis(T_('Tret de la carpeta segura: {n}', { n: elements(n) }));
  } catch (e) { error(e); }
  surtSeleccio(false); refresca({ nomesActiu: true });
}
async function esborraDeCaixa(sel) {
  if (!(await confirma(T_('Esborra per sempre'), T_("S'esborraran per sempre {n}. No es podran recuperar.", { n: elements(sel.length) }), T_('Esborra per sempre'), true))) return;
  try { await fs.caixaEsborra(sel.map((a) => a.id)); avis(T_('Esborrat: {n}', { n: elements(sel.length) })); } catch (e) { error(e); }
  surtSeleccio(false); refresca({ nomesActiu: true });
}
async function menuCaixa(k) {
  if (k === 'tanca') { await tancaCaixa(); refresca({ nomesActiu: true }); }
  else if (k === 'pin') {
    const pin = await demanaPinNou(); if (!pin) return;
    try { await fs.caixaCanviaPin(pin); avis(T_('PIN canviat')); } catch (e) { error(e); }
  } else if (k === 'empremta') {
    const st = await fs.caixaEstat();
    if (st.empremta) { await fs.caixaTreuEmpremta(); avis(T_('Empremta desactivada')); } else await activaEmpremta();
  }
}

// ================================================================ 9. Passar arxius a l'ordinador (wifi)
let treuServidor = null;
export function paginaWeb() {
  const tx = {
    titol: T_('Arxius del mòbil'), puja: T_('Envia arxius al mòbil'), arrossega: T_('Arrossega arxius aquí o toca per triar-los'),
    inici: T_('Inici'), buit: T_('Carpeta buida'), baixa: T_('Baixa'), pujant: T_('Enviant…'), fet: T_('Enviat'), error: T_('Error'),
    tancat: T_("Connexió perduda. Torna a obrir l'adreça des de l'app."), carpeta: T_('carpeta'), mira: T_('Mira'),
  };
  return `<!doctype html><html lang="${I18N.llengua}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Xoriguer Arxius</title><style>
:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;font:15px 'Segoe UI',Roboto,system-ui,sans-serif;color:#F6EFE2;background:linear-gradient(180deg,#24344A,#1A2533) fixed;min-height:100vh}
header{display:flex;align-items:center;gap:10px;padding:14px 20px;background:#2A3B54;border-bottom:1px solid #41506A}header b{font-size:18px}header b span{color:#FFA82E}
main{max-width:980px;margin:0 auto;padding:16px}nav{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:12px;color:#B9B2A5}nav a{color:#F6EFE2;cursor:pointer;text-decoration:none;padding:2px 6px;border-radius:6px}nav a:hover{background:#31405A}
.zona{border:2px dashed #41506A;border-radius:14px;padding:18px;text-align:center;color:#B9B2A5;margin-bottom:14px;cursor:pointer}.zona.sobre{border-color:#FFA82E;background:rgba(255,168,46,.08)}
table{width:100%;border-collapse:collapse;background:#27354A;border-radius:14px;overflow:hidden}td{padding:10px 12px;border-top:1px solid #31405A}tr:first-child td{border-top:0}
td.n{width:100%}td.m,td.d{white-space:nowrap;color:#B9B2A5;font-size:13px}a.dir{color:#FFA82E;cursor:pointer;font-weight:600}a.bx{color:#F6EFE2;background:#31405A;border:1px solid #41506A;padding:5px 10px;border-radius:8px;text-decoration:none;font-size:13px}
#pujades div{padding:6px 10px;font-size:13px;color:#B9B2A5}.ok{color:#4CC38A!important}.err{color:#ff8a80!important}
</style></head><body><header><b>Xoriguer <span>Arxius</span></b><span style="color:#B9B2A5">· ${esc(tx.titol)}</span></header><main>
<nav id="nav"></nav><div class="zona" id="zona">⬆ ${esc(tx.puja)} — ${esc(tx.arrossega)}<input type="file" id="fit" multiple hidden></div><div id="pujades"></div>
<table id="t"></table></main><script>
const K=new URLSearchParams(location.search).get('k'),TX=${JSON.stringify(tx)},MEDI=/\.(jpe?g|png|gif|webp|bmp|svg|mp4|webm|mkv|mov|m4v|mp3|m4a|ogg|opus|wav|flac|aac|pdf|txt)$/i;let ara='',arrels=[];
const e=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mida=b=>{const u=['B','KB','MB','GB'];let i=0;while(b>=1024&&i<3){b/=1024;i++}return (i?b.toFixed(b<10?1:0):b)+' '+u[i]};
async function obre(p){let r;try{r=await (await fetch('/api/llista?k='+K+'&p='+encodeURIComponent(p))).json()}catch{document.getElementById('t').innerHTML='<tr><td>'+TX.tancat+'</td></tr>';return}
ara=r.cami;if(!p)arrels=r.arxius;document.getElementById('zona').style.display=ara?'':'none';
let nav='<a data-p="">'+TX.inici+'</a>';if(ara){const a=arrels.find(x=>ara===x.cami||ara.startsWith(x.cami+'/'));if(a){let c=a.cami;nav+=' › <a data-p="'+e(c)+'">'+e(a.nom)+'</a>';for(const s of ara.slice(c.length).split('/').filter(Boolean)){c+='/'+s;nav+=' › <a data-p="'+e(c)+'">'+e(s)+'</a>'}}}
document.getElementById('nav').innerHTML=nav;
document.getElementById('t').innerHTML=r.arxius.length?r.arxius.map(f=>f.dir?'<tr><td class="n">📁 <a class="dir" data-p="'+e(f.cami)+'">'+e(f.nom)+'</a></td><td class="m">'+TX.carpeta+'</td><td></td></tr>'
:'<tr><td class="n">'+e(f.nom)+'</td><td class="m">'+mida(f.mida)+'</td><td class="d">'+(MEDI.test(f.nom)?'<a class="bx" target="_blank" href="/api/veure?k='+K+'&p='+encodeURIComponent(f.cami)+'">'+TX.mira+'</a> ':'')+'<a class="bx" href="/api/baixa?k='+K+'&p='+encodeURIComponent(f.cami)+'">'+TX.baixa+'</a></td></tr>').join(''):'<tr><td>'+TX.buit+'</td></tr>'}
document.addEventListener('click',ev=>{const a=ev.target.closest('[data-p]');if(a){ev.preventDefault();obre(a.dataset.p)}});
const zona=document.getElementById('zona'),fit=document.getElementById('fit');zona.onclick=()=>fit.click();fit.onchange=()=>puja([...fit.files]);
zona.ondragover=ev=>{ev.preventDefault();zona.classList.add('sobre')};zona.ondragleave=()=>zona.classList.remove('sobre');
zona.ondrop=ev=>{ev.preventDefault();zona.classList.remove('sobre');puja([...ev.dataTransfer.files])};
async function puja(fs){const dir=ara;for(const f of fs){const d=document.createElement('div');d.textContent=TX.pujant+' '+f.name;document.getElementById('pujades').prepend(d);
await new Promise(res=>{const x=new XMLHttpRequest();x.open('PUT','/api/puja?k='+K+'&p='+encodeURIComponent(dir)+'&nom='+encodeURIComponent(f.name));
x.upload.onprogress=p=>{d.textContent=TX.pujant+' '+f.name+' '+Math.round(100*p.loaded/p.total)+'%'};x.onload=()=>{d.textContent=(x.status==200?'✔ '+TX.fet:'✖ '+TX.error)+' '+f.name;d.className=x.status==200?'ok':'err';res()};
x.onerror=()=>{d.textContent='✖ '+TX.error+' '+f.name;d.className='err';res()};x.send(f)})}if(ara===dir)obre(dir)}
obre('');
</script></body></html>`;
}

/** Codi QR (biblioteca qrcode de Kazuhiko Arase, MIT, vendor/qrcode.js) com a SVG. */
function qrSVG(text) {
  if (!window.qrcode) return '';
  const q = window.qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), m = 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#1E2A3B"/></svg>`;
}

async function pintaWifi({ el, v }) {
  if (!v.url) {
    el.innerHTML = `<div class="pantalla-eina"><div class="gran-ic"><svg class="ic"><use href="#i-wifi"/></svg></div>
      <h2>${esc(T_("Passa arxius a l'ordinador"))}</h2>
      <p>${esc(T_("Sense cables: des del navegador de l'ordinador (o d'una tauleta) veuràs les carpetes del mòbil, en podràs baixar arxius i n'hi podràs enviar."))}</p>
      <ul class="suau petit"><li>${esc(T_('El mòbil i l\'ordinador han d\'estar connectats a la mateixa wifi.'))}</li>
        <li>${esc(T_("Només funciona mentre tinguis aquesta pantalla oberta. No passa per Internet."))}</li></ul>
      <button type="button" class="primari gros" data-accio="wifiinicia"><svg class="ic"><use href="#i-wifi"/></svg>${esc(T_('Activa'))}</button></div>`;
    return;
  }
  el.innerHTML = `<div class="pantalla-eina"><div class="gran-ic actiu"><svg class="ic"><use href="#i-wifi"/></svg></div>
    <p>${esc(T_("A l'ordinador, obre el navegador (Chrome, Edge, Firefox...) i escriu aquesta adreça:"))}</p>
    <div class="adreca" data-no-t>${esc(v.url)}</div>
    <div class="qr" aria-label="${esc(T_('Codi QR de l\'adreça'))}">${qrSVG(v.url)}</div>
    <p class="suau petit">${esc(T_('Des d\'una tauleta o un altre mòbil, també pots fer una foto a aquest codi QR.'))}</p>
    <button type="button" data-accio="wificopia">${icPetit('cami')}${esc(T_("Copia l'adreça"))}</button>
    <p class="suau petit">${esc(T_("Deixa aquesta pantalla oberta mentre passes els arxius. La pantalla no s'apagarà."))}</p>
    <h3>${esc(T_('Arxius passats'))}</h3>
    <div class="registre" id="wifi-reg">${(v.log || []).map(filaLog).join('') || `<p class="suau petit">${esc(T_('Encara cap.'))}</p>`}</div>
    <button type="button" class="perill gros" data-accio="wifiatura">${esc(T_('Atura'))}</button></div>`;
}
const filaLog = (x) => `<div class="petit">${x.accio === 'puja' ? '⬇ ' + esc(T_('Rebut al mòbil')) : x.accio === 'veu' ? '👁 ' + esc(T_("Vist a l'ordinador")) : '⬆ ' + esc(T_("Baixat a l'ordinador"))}: <b>${esc(x.nom)}</b> · ${esc(mida(x.mida))}</div>`;
const accionsWifi = {
  wifiinicia: async () => {
    const v = vistaAra();
    try {
      const r = await fs.servidorInicia(paginaWeb(), E.unitats.map(nomUnitat));
      v.url = r.url; v.log = [];
      treuServidor?.();
      treuServidor = onEsdeveniment('servidor', (x) => {
        v.log.unshift(x); v.log.length = Math.min(v.log.length, 50);
        const reg = document.getElementById('wifi-reg'); if (reg) reg.innerHTML = v.log.map(filaLog).join('');
        if (x.accio === 'puja') vibra(15);
      });
      refresca({ nomesActiu: true });
    } catch (e) { error(e); }
  },
  wifiatura: () => { aturaWifi(vistaAra()); refresca({ nomesActiu: true }); },
  wificopia: async () => { try { await navigator.clipboard.writeText(vistaAra().url); avis(T_('Adreça copiada')); } catch { /* res */ } },
};
function aturaWifi(v) { if (!v?.url) return; fs.servidorAtura(); treuServidor?.(); treuServidor = null; v.url = null; }

// ================================================================ 4. Arxius rebuts d'altres apps
export async function comprovaCompartits() {
  let r;
  try { r = await fs.compartits(); } catch { return; }
  if (!r.arxius?.length) return;
  mostraRebuts(r.arxius);
  const n = r.arxius.length;
  const int = arrelInterna();
  const ops = [
    { id: E.descarregues || uneix(int, 'Download'), text: T_('A Descàrregues'), ic: 'extreu' },
    { id: uneix(int, 'Documents'), text: T_('A Documents'), ic: 'text-nou' },
    { id: uneix(int, 'Pictures'), text: T_('A Imatges'), ic: 'mostra' },
    ...C.favorits.slice(0, 4).map((f) => ({ id: f.cami, text: T_('A «{c}»', { c: f.nom }), ic: 'estrella' })),
    '-', { id: 'tria', text: T_('Tria una altra carpeta…'), ic: 'carpeta-nova' },
  ];
  const k = await fulla(n === 1 ? T_('Has rebut «{n}». On el vols desar?', { n: r.arxius[0].nom === 'text' ? T_('Text') : r.arxius[0].nom }) : T_('Has rebut {n}. On els vols desar?', { n: elements(n) }), ops);
  if (!k) return;
  if (k === 'tria') { anaInici(); avis(T_('Obre la carpeta on els vols desar i toca «Desa aquí».'), 4000); return; }
  if (!(await fs.existeix(k))) { try { await fs.creaCarpeta(k); } catch { /* res */ } }
  desaRebuts(k);
}
onEsdeveniment('compartit', () => comprovaCompartits());

// ================================================================ 5. Canviar el nom de molts arxius alhora
function nomsNous(sel, o) {
  const pad = String(o.inici + sel.length - 1).length;
  return sel.map((a, i) => {
    const e = a.dir || !ext(a.nom) ? '' : '.' + ext(a.nom);
    const b = a.dir ? a.nom : base(a.nom);
    if (o.mode === 'numera') return `${o.base}${o.base ? ' ' : ''}${String(o.inici + i).padStart(Math.max(pad, o.zeros ? 3 : 1), '0')}${e}`;
    if (o.mode === 'substitueix') return o.cerca ? b.split(o.cerca).join(o.per) + e : a.nom;
    return `${o.davant}${b}${o.darrere}${e}`;
  });
}
export async function reanomenaVaris(sel) {
  const llista = [...sel];
  let cos;
  const llegeixO = () => ({
    mode: cos.querySelector('input[name=rmode]:checked').value,
    base: cos.querySelector('#r-base').value.trim(), inici: Math.max(0, parseInt(cos.querySelector('#r-inici').value, 10) || 1), zeros: cos.querySelector('#r-zeros').checked,
    cerca: cos.querySelector('#r-cerca').value, per: cos.querySelector('#r-per').value,
    davant: cos.querySelector('#r-davant').value, darrere: cos.querySelector('#r-darrere').value,
  });
  const preview = () => {
    const o = llegeixO();
    for (const m of ['numera', 'substitueix', 'afegeix']) cos.querySelector(`#rm-${m}`).hidden = o.mode !== m;
    const nous = nomsNous(llista, o);
    cos.querySelector('#r-prev').innerHTML = llista.slice(0, 6).map((a, i) => `<div><span class="suau">${esc(a.nom)}</span> → <b>${esc(nous[i])}</b></div>`).join('') + (llista.length > 6 ? `<div class="suau">… ${esc(T_('i {n} més', { n: llista.length - 6 }))}</div>` : '');
  };
  const o = await dialeg({
    titol: T_('Canvia el nom a {n}', { n: elements(llista.length) }),
    html: `<label class="opcio"><span>${esc(T_('Posa un nom i numera\'ls'))}</span><input type="radio" name="rmode" value="numera" checked></label>
      <div id="rm-numera" class="sub"><label class="camp"><span>${esc(T_('Nom'))}</span><input type="text" id="r-base" value="${esc(T_('Foto'))}"></label>
        <div class="dues"><label class="camp"><span>${esc(T_('Comença pel'))}</span><input type="text" inputmode="numeric" id="r-inici" value="1"></label>
        <label class="opcio"><span>${esc(T_('Amb zeros (001)'))}</span><input type="checkbox" id="r-zeros" checked></label></div></div>
      <label class="opcio"><span>${esc(T_('Canvia un tros del nom'))}</span><input type="radio" name="rmode" value="substitueix"></label>
      <div id="rm-substitueix" class="sub" hidden><label class="camp"><span>${esc(T_('Busca'))}</span><input type="text" id="r-cerca"></label>
        <label class="camp"><span>${esc(T_('Canvia per'))}</span><input type="text" id="r-per"></label></div>
      <label class="opcio"><span>${esc(T_('Afegeix text al davant o al darrere'))}</span><input type="radio" name="rmode" value="afegeix"></label>
      <div id="rm-afegeix" class="sub" hidden><label class="camp"><span>${esc(T_('Al davant'))}</span><input type="text" id="r-davant"></label>
        <label class="camp"><span>${esc(T_('Al darrere (abans de l\'extensió)'))}</span><input type="text" id="r-darrere"></label></div>
      <h3>${esc(T_('Com quedaran'))}</h3><div class="previsualitza" id="r-prev" data-no-t></div>
      <p class="suau petit">${esc(T_("S'ordenen com els veus a la llista. L'extensió (.jpg, .pdf...) no es toca."))}</p>`,
    botons: [{ text: T_('Cancel·la'), valor: null, classe: 'discret' }, { text: T_('Canvia els noms'), classe: 'primari', valor: () => {
      const x = llegeixO(); const nous = nomsNous(llista, x);
      const mal = nous.find((n) => nomValid(n)); if (mal !== undefined) { avis(nomValid(mal)); return undefined; }
      if (new Set(nous.map((n) => n.toLowerCase())).size !== nous.length) { avis(T_('Hi hauria dos noms iguals.')); return undefined; }
      return x;
    } }],
    enObrir: (c) => { cos = c; c.addEventListener('input', preview); c.addEventListener('change', preview); preview(); },
  });
  if (!o) return;
  const nous = nomsNous(llista, o);
  let fets = 0, errors = 0;
  await ambProgres(T_('Canviant els noms…'), async () => {
    // si algun nom nou és el d'un altre arxiu de la llista, primer tots a un nom temporal
    const actuals = new Set(llista.map((a) => a.nom.toLowerCase()));
    const creuat = nous.some((n, i) => n.toLowerCase() !== llista[i].nom.toLowerCase() && actuals.has(n.toLowerCase()));
    const ara = llista.map((a) => a.cami);
    if (creuat) {
      for (let i = 0; i < llista.length; i++) {
        try { const r = await fs.reanomena(ara[i], `.xren-${Date.now()}-${i}`); ara[i] = r.cami; } catch { errors++; }
      }
    }
    for (let i = 0; i < llista.length; i++) {
      if (!creuat && nous[i] === llista[i].nom) continue;
      try { const r = await fs.reanomena(ara[i], nous[i]); canviaCamiFavorit(llista[i].cami, r); E.fora.add(llista[i].cami); fets++; } catch { errors++; }
    }
  }, { cancelable: false });
  surtSeleccio(false);
  avis(errors ? T_('Canviats: {a}. No s\'han pogut canviar: {b}.', { a: fets, b: errors }) : T_('Canviats: {n}', { n: elements(fets) }), 3500);
  refresca();
}

// ================================================================ registre de vistes
export const EINES = {
  neteja: { titol: () => T_('Allibera espai'), pinta: pintaNeteja, ic: 'escombra', accions: accionsNeteja, senseSeleccio: true,
    menu: () => [{ id: 'reescaneja', text: T_('Torna a buscar'), ic: 'actualitza' }], accioMenu: (k, v) => { if (k === 'reescaneja') { v.fet = false; refresca({ nomesActiu: true, silenci: false }); } } },
  grup: { titol: (v) => GRUPS[v.id]?.t() || '', pinta: pintaGrup, ic: 'escombra', accions: { seltot: () => selecciona(T().llistat.map((a) => a.cami)) } },
  duplicats: { titol: () => T_('Duplicats'), pinta: pintaDuplicats, ic: 'copia', molles: true, accions: accionsDup,
    menu: () => [{ id: 'reescaneja', text: T_('Torna a buscar'), ic: 'actualitza' }], accioMenu: (k, v) => { if (k === 'reescaneja') { v.res = null; refresca({ nomesActiu: true, silenci: false }); } } },
  apps: { titol: () => T_('Apps'), pinta: pintaApps, ic: 'apps', filtrable: true,
    accions: { ordreapps: async () => {
      const v = vistaAra();
      const k = await fulla(T_('Ordena per'), [{ id: 'nom', text: T_('Nom'), ic: 'ordena', marcat: (v.ordre || 'nom') === 'nom' }, { id: 'mida', text: T_('Mida'), ic: 'ordena', marcat: v.ordre === 'mida' },
        { id: 'data', text: T_('Instal·lació'), ic: 'ordena', marcat: v.ordre === 'data' }]);
      if (k) { v.ordre = k; refresca({ nomesActiu: true }); }
    } },
    menu: () => [{ id: 'sistema', text: T_('Mostra també les del sistema'), ic: 'ull', marcat: C.appsSistema }, { id: 'tot', text: T_('Selecciona-ho tot'), ic: 'tot' }],
    accioMenu: (k) => { if (k === 'sistema') { C.appsSistema = !C.appsSistema; desa(); refresca({ nomesActiu: true }); } else if (k === 'tot') selecciona(T().llistat.map((a) => a.cami)); },
    fulla: fullaApp, obre: fullaApp,
    barraSel: () => [['copiaapp', 'desa', T_('Còpia (APK)')], ['desinstalla', 'paperera', T_('Desinstal·la')]],
    fesSel: async (k, sel) => {
      if (k === 'copiaapp') return copiaApps(sel);
      if (k === 'desinstalla') { surtSeleccio(); for (const a of sel) await fs.desinstalla(a.paquet).catch(error); }
    } },
  caixa: { titol: () => T_('Carpeta segura'), pinta: pintaCaixa, ic: 'cadenat', accions: accionsCaixa,
    menu: () => [{ id: 'tanca', text: T_('Tanca-la ara'), ic: 'cadenat' }, { id: 'pin', text: T_('Canvia el PIN'), ic: 'reanomena' }, { id: 'empremta', text: T_("Obre amb l'empremta (activa o desactiva)"), ic: 'empremta' }],
    accioMenu: async (k) => { const st = await fs.caixaEstat(); if (!st.oberta && k !== 'tanca') { avis(T_('Primer obre-la.')); return; } menuCaixa(k); },
    obre: obreDeCaixa,
    fulla: async (a) => {
      const k = await fulla(a.nom, [{ id: 'obre', text: T_('Obre'), ic: 'ull' }, { id: 'treu', text: T_('Treu de la carpeta segura'), ic: 'restaura' }, '-',
        { id: 'esborra', text: T_('Esborra per sempre'), ic: 'paperera', perill: true }]);
      if (k === 'obre') obreDeCaixa(a); else if (k === 'treu') treuDeCaixa([a]); else if (k === 'esborra') esborraDeCaixa([a]);
    },
    barraSel: () => [['treu', 'restaura', T_('Treu-los')], ['esborra', 'paperera', T_('Esborra')]],
    fesSel: (k, sel) => (k === 'treu' ? treuDeCaixa(sel) : esborraDeCaixa(sel)),
    enSortir: () => tancaCaixa(),
    enTornar: () => refresca({ nomesActiu: true }) },
  wifi: { titol: () => T_("Passa a l'ordinador"), pinta: pintaWifi, ic: 'wifi', accions: accionsWifi, enSortir: aturaWifi, noRefresquis: true, senseSeleccio: true },
};
void comparteix; void NATIU;
