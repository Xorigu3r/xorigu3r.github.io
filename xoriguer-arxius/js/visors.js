// Xoriguer Arxius — visors integrats: fotos (zoom i lliscar), vídeo, música (llista seguida), text (editable), ZIP i PDF.
import { T_, $, esc, mida, data, tipus, base, nomExtraccio } from './util.js';
import { fs, NATIU, urlDe } from './fs.js';

let A = {};                       // funcions de l'app (configura)
export function configura(api) { A = api; }

const PDF_PAQUET = 'cat.xoriguer.pdf';
const PDF_APK = 'https://xorigu3r.github.io/baixades/XoriguerPDF.apk';
const S = { obert: false, llista: [], i: 0, tipus: '', abansDeTancar: null, neteja: null };

export const obert = () => S.obert;

export async function tanca() {
  if (S.abansDeTancar && !(await S.abansDeTancar())) return false;
  netejaActual();
  S.obert = false;
  $('visor').hidden = true;
  $('visor').className = 'visor';
  $('v-cos').innerHTML = '';
  if (S.canviat) { S.canviat = false; A.refresca?.({ silenci: true }); }
  return true;
}
$('v-tanca').onclick = () => tanca();
$('v-ant').onclick = () => mou(-1);
$('v-seg').onclick = () => mou(1);

function netejaActual() {
  S.neteja?.(); S.neteja = null; S.abansDeTancar = null;
  for (const m of $('v-cos').querySelectorAll('video,audio')) { try { m.pause(); m.removeAttribute('src'); m.load(); } catch { /* res */ } }
}

function obreCaixa(a, sub = '') {
  S.obert = true;
  $('visor').hidden = false;
  $('v-nom').textContent = a.nom;
  $('v-sub').textContent = sub;
  $('v-accions').innerHTML = '';
  $('v-ant').hidden = $('v-seg').hidden = true;
}

function boto(ic, etiqueta, fn, id = '') {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'ic-boto'; if (id) b.id = id;
  b.setAttribute('aria-label', etiqueta); b.title = etiqueta;
  b.innerHTML = `<svg class="ic"><use href="#i-${ic}"/></svg>`;
  b.onclick = fn;
  $('v-accions').appendChild(b);
  return b;
}

/** Arxiu obert des d'una altra app (còpia temporal): botó per desar-lo de debò a Descàrregues. */
function botoDesaCopia(a) {
  if (!a.temporal) return;
  boto('desa', T_('Desa una còpia a Descàrregues'), async () => {
    try {
      const d = A.descarregues();
      await A.ambProgres(T_('Copiant…'), () => fs.copia([a.cami], d, false, 'reanomena'));
      A.avis(T_('Desat a Descàrregues'));
    } catch (e) { A.error(e); }
  });
}

function accionsComunes(a) {
  botoDesaCopia(a);
  boto('comparteix', T_('Comparteix'), () => A.comparteix([a]));
  if (a.temporal) return;
  if (a.caixa) return;   // còpia temporal de la carpeta segura: només mirar-la i compartir-la
  boto('menu', T_('Més opcions'), async () => {
    const k = await A.fulla(a.nom, [
      { id: 'obreamb', text: T_('Obre amb…'), ic: 'obre' },
      { id: 'propietats', text: T_('Propietats'), ic: 'info' }, '-',
      { id: 'paperera', text: T_('Esborra'), ic: 'paperera', perill: true }]);
    if (k === 'obreamb') A.obreAmb(a);
    else if (k === 'propietats') A.propietats([a]);
    else if (k === 'paperera') esborraActual(a);
  });
}

async function esborraActual(a) {
  const fet = await A.esborra([a]);
  if (!fet) return;
  S.canviat = false;   // esborra() ja refresca la llista
  S.llista.splice(S.i, 1);
  if (!S.llista.length) { tanca(); return; }
  S.i = Math.min(S.i, S.llista.length - 1);
  mostra();
}

/** Obre un arxiu. germans: els arxius de la mateixa vista (per passar d'una foto a l'altra) */
export async function obre(a, germans = [a], o = {}) {
  const t = tipus(a);
  if (['imatge', 'video', 'audio'].includes(t)) {
    S.llista = germans.filter((x) => tipus(x) === t);
    S.i = Math.max(0, S.llista.findIndex((x) => x.cami === a.cami));
    if (!S.llista.length) { S.llista = [a]; S.i = 0; }
    S.tipus = t;
    mostra();
    return;
  }
  S.llista = [a]; S.i = 0; S.tipus = t;
  if (t === 'text') return visorText(a, o);
  if (t === 'zip' || t === 'comprimit') return visorZip(a);
  if (t === 'pdf') return obrePdf(a);
  if (t === 'apk') return obreExtern(a, { generic: true });
  if (t === 'altres') return visorGeneric(a);
  return obreExtern(a, { generic: true });
}

function mou(d) {
  if (S.llista.length < 2) return;
  S.i = (S.i + d + S.llista.length) % S.llista.length;
  mostra();
}
function mostra() {
  netejaActual();
  const a = S.llista[S.i];
  if (S.tipus === 'imatge') visorImatge(a);
  else if (S.tipus === 'video') visorVideo(a);
  else if (S.tipus === 'audio') visorAudio(a);
}
const posicio = () => (S.llista.length > 1 ? `${S.i + 1} / ${S.llista.length}` : '');

// ---------------------------------------------------------------- fotos
function visorImatge(a) {
  obreCaixa(a, [posicio(), mida(a.mida), data(a.mod)].filter(Boolean).join(' · '));
  const v = $('visor'); v.classList.add('complet'); v.classList.remove('net');
  accionsComunes(a);
  const multi = S.llista.length > 1;
  $('v-ant').hidden = $('v-seg').hidden = !multi;
  const cos = $('v-cos');
  cos.innerHTML = '<div class="v-img-caixa"><img class="v-img" alt="" draggable="false"></div>';
  const caixa = cos.firstElementChild, img = caixa.firstElementChild;
  img.onerror = () => { cos.innerHTML = `<div class="v-generic">${A.icona(a)}<p>${esc(T_("No s'ha pogut mostrar aquesta imatge."))}</p></div>`; };
  // primer la miniatura (surt de seguida), després la imatge sencera
  img.src = urlDe(a.cami);
  S.neteja = zoomable(img, caixa, { onLlisca: multi ? mou : null, onToc: () => v.classList.toggle('net') });
  // precarrega la següent
  if (multi) { const s = S.llista[(S.i + 1) % S.llista.length]; const p = new Image(); p.src = urlDe(s.cami); }
}

/** Zoom amb dos dits, doble toc i arrossegar; lliscar per passar de foto quan no hi ha zoom. */
function zoomable(img, caixa, { onLlisca, onToc }) {
  let s = 1, tx = 0, ty = 0;
  const pts = new Map();
  let g = null, tocAnt = 0, tTap = 0;
  const aplica = (anim) => {
    img.style.transition = anim ? 'transform .2s ease-out' : 'none';
    img.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
  };
  const centre = () => { const r = caixa.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
  const limita = () => {
    const c = centre();
    const mx = Math.max(0, (img.offsetWidth * s - c.w) / 2), my = Math.max(0, (img.offsetHeight * s - c.h) / 2);
    tx = Math.max(-mx, Math.min(mx, tx)); ty = Math.max(-my, Math.min(my, ty));
  };
  // amb transform-origin al centre de la imatge (que és el centre de la caixa): punt P de pantalla → zoom al voltant de P
  const zoomA = (s1, px, py) => {
    const c = centre();
    tx = px - c.x - (s1 / s) * (px - c.x - tx);
    ty = py - c.y - (s1 / s) * (py - c.y - ty);
    s = s1;
  };
  img.style.transformOrigin = '50% 50%';
  const mitja = () => { const p = [...pts.values()]; return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) }; };
  const baixa = (e) => {
    caixa.setPointerCapture?.(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const m = mitja(); g = { tipus: 'pinça', s0: s, tx0: tx, ty0: ty, m0: m }; }
    else if (pts.size === 1) g = { tipus: 'un', x0: e.clientX, y0: e.clientY, tx0: tx, ty0: ty, t: Date.now(), mogut: false };
  };
  const mov = (e) => {
    if (!pts.has(e.pointerId) || !g) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.tipus === 'pinça' && pts.size >= 2) {
      const m = mitja();
      const s1 = Math.max(1, Math.min(8, (g.s0 * m.d) / Math.max(1, g.m0.d)));
      const c = centre();
      tx = m.x - c.x - (s1 / g.s0) * (g.m0.x - c.x - g.tx0);
      ty = m.y - c.y - (s1 / g.s0) * (g.m0.y - c.y - g.ty0);
      s = s1; aplica(false);
    } else if (g.tipus === 'un') {
      const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      if (Math.hypot(dx, dy) > 8) g.mogut = true;
      if (s > 1.01) { tx = g.tx0 + dx; ty = g.ty0 + dy; limita(); aplica(false); }
      else if (onLlisca && Math.abs(dx) > Math.abs(dy)) { tx = dx; aplica(false); }
    }
  };
  const puja = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (!g) return;
    if (g.tipus === 'pinça') {
      if (pts.size === 1) { const p = [...pts.values()][0]; g = { tipus: 'un', x0: p.x, y0: p.y, tx0: tx, ty0: ty, t: 0, mogut: true }; }
      else { if (s < 1.05) { s = 1; tx = 0; ty = 0; } limita(); aplica(true); g = null; }
      return;
    }
    const dx = e.clientX - g.x0;
    if (s <= 1.01) {
      if (onLlisca && g.mogut && Math.abs(dx) > 60) { onLlisca(dx < 0 ? 1 : -1); g = null; return; }
      tx = 0; ty = 0; aplica(true);
    }
    if (!g.mogut && Date.now() - g.t < 350) {
      const ara = Date.now();
      if (ara - tocAnt < 300) {   // doble toc: zoom ×2,5 o tornar
        clearTimeout(tTap); tocAnt = 0;
        if (s > 1.01) { s = 1; tx = 0; ty = 0; } else { zoomA(2.5, e.clientX, e.clientY); limita(); }
        aplica(true);
      } else { tocAnt = ara; tTap = setTimeout(() => onToc?.(), 300); }
    }
    g = null;
  };
  const roda = (e) => { e.preventDefault(); const s1 = Math.max(1, Math.min(8, s * (e.deltaY < 0 ? 1.2 : 1 / 1.2))); zoomA(s1, e.clientX, e.clientY); if (s1 === 1) { tx = 0; ty = 0; } limita(); aplica(false); };
  const tecla = (e) => { if (e.key === 'ArrowLeft') onLlisca?.(-1); else if (e.key === 'ArrowRight') onLlisca?.(1); };
  caixa.addEventListener('pointerdown', baixa);
  caixa.addEventListener('pointermove', mov);
  caixa.addEventListener('pointerup', puja);
  caixa.addEventListener('pointercancel', puja);
  caixa.addEventListener('wheel', roda, { passive: false });
  document.addEventListener('keydown', tecla);
  return () => { clearTimeout(tTap); document.removeEventListener('keydown', tecla); };
}

// ---------------------------------------------------------------- vídeo
function visorVideo(a) {
  obreCaixa(a, [posicio(), mida(a.mida)].filter(Boolean).join(' · '));
  accionsComunes(a);
  $('v-ant').hidden = $('v-seg').hidden = S.llista.length < 2;
  const url = urlDe(a.cami);
  if (!url) { $('v-cos').innerHTML = `<div class="v-generic">${A.icona(a)}<p>${esc(T_('A la demostració no hi ha vídeos de veritat.'))}</p></div>`; return; }
  $('v-cos').innerHTML = `<video controls autoplay playsinline preload="metadata"></video>`;
  const vid = $('v-cos').firstElementChild;
  vid.onerror = () => { $('v-cos').innerHTML = `<div class="v-generic">${A.icona(a)}<p>${esc(T_('Aquest vídeo no es pot reproduir aquí.'))}</p><div class="botons"><button type="button" class="primari" id="v-ext">${esc(T_('Obre amb una altra app'))}</button></div></div>`; $('v-ext').onclick = () => A.obreAmb(a); };
  vid.src = url;
}

// ---------------------------------------------------------------- música
function visorAudio(a) {
  obreCaixa(a, posicio());
  accionsComunes(a);
  const url = urlDe(a.cami);
  const multi = S.llista.length > 1;
  $('v-cos').innerHTML = `<div class="v-musica"><div class="portada" id="v-portada">${A.icona(a)}</div>
    <div class="nom-canco">${esc(base(a.nom))}</div><div class="suau petit">${esc(mida(a.mida))}</div>
    ${url ? '<audio controls autoplay preload="metadata"></audio>' : `<p class="suau">${esc(T_('A la demostració no hi ha música de veritat.'))}</p>`}
    ${multi ? `<div class="botons"><button type="button" id="v-a-ant"><svg class="ic"><use href="#i-enrere"/></svg>${esc(T_('Anterior'))}</button>
      <button type="button" id="v-a-seg">${esc(T_('Següent'))}<svg class="ic"><use href="#i-endavant"/></svg></button></div>` : ''}</div>`;
  if (multi) { $('v-a-ant').onclick = () => mou(-1); $('v-a-seg').onclick = () => mou(1); }
  A.miniatura(a, 600).then((s) => { const p = $('v-portada'); if (s && p && S.llista[S.i] === a) p.innerHTML = `<img src="${s}" alt="">`; });
  const au = $('v-cos').querySelector('audio');
  if (au) {
    au.src = url;
    au.onended = () => { if (multi && S.i < S.llista.length - 1) mou(1); };
    au.onerror = () => { A.avis(T_('Aquest àudio no es pot reproduir aquí.')); };
  }
}

// ---------------------------------------------------------------- text
async function visorText(a, o = {}) {
  obreCaixa(a, mida(a.mida));
  $('v-cos').innerHTML = `<div class="carregant"><div class="roda"></div></div>`;
  let r;
  try { r = await fs.llegeixText(a.cami); } catch (e) { tanca(); A.error(e); return; }
  const binari = /\u0000/.test(r.text.slice(0, 8000)) || (r.text.slice(0, 4000).match(/�/g) || []).length > 20;
  const nomesLectura = r.tallat || binari || a.caixa || a.temporal;
  botoDesaCopia(a);
  let original = r.text, ajusta = true;
  $('v-cos').innerHTML = `<div class="v-text">
    ${r.tallat ? `<div class="v-avis">${esc(T_("L'arxiu és molt gran: només se'n mostra el principi i no es pot desar."))}</div>` : ''}
    ${binari ? `<div class="v-avis">${esc(T_("Sembla que no és un arxiu de text: es mostra només per mirar-lo."))}</div>` : ''}
    <textarea class="ajusta" spellcheck="false" autocapitalize="off" ${nomesLectura ? 'readonly' : ''}></textarea></div>`;
  const ta = $('v-cos').querySelector('textarea');
  ta.value = r.text;
  const bDesa = !nomesLectura ? boto('desa', T_('Desa'), () => desa()) : null;
  if (bDesa) bDesa.disabled = true;
  boto('llista', T_('Ajusta les línies'), () => { ajusta = !ajusta; ta.classList.toggle('ajusta', ajusta); });
  boto('comparteix', T_('Comparteix'), () => A.comparteix([a]));
  ta.oninput = () => { if (bDesa) bDesa.disabled = ta.value === original; $('v-sub').textContent = ta.value === original ? mida(a.mida) : T_('Canvis sense desar'); };
  async function desa() {
    try {
      const f = await fs.escriuText(a.cami, ta.value);
      original = ta.value; a.mida = f.mida; a.mod = f.mod;
      bDesa.disabled = true; $('v-sub').textContent = mida(f.mida);
      S.canviat = true;
      A.avis(T_('Desat'));
      return true;
    } catch (e) { A.error(e); return false; }
  }
  S.abansDeTancar = async () => {
    if (nomesLectura || ta.value === original) return true;
    const v = await A.dialeg({ titol: T_('Desar els canvis?'), html: `<p>${esc(T_('Has canviat «{n}».', { n: a.nom }))}</p>`,
      botons: [{ text: T_('Cancel·la'), valor: null, classe: 'discret' }, { text: T_('No desis'), valor: 'no', classe: 'perill' }, { text: T_('Desa'), valor: 'si', classe: 'primari' }] });
    if (!v) return false;
    if (v === 'si') return desa();
    return true;
  };
  if (o.edita && !nomesLectura) setTimeout(() => ta.focus(), 80);
}

// ---------------------------------------------------------------- ZIP
async function visorZip(a) {
  obreCaixa(a, mida(a.mida));
  accionsComunes(a);
  $('v-cos').innerHTML = `<div class="carregant"><div class="roda"></div></div>`;
  let r;
  try { r = await fs.llistaZip(a.cami); } catch (e) { tanca(); A.error(e); return; }
  const fitxers = r.entrades.filter((e) => !e.dir);
  const total = fitxers.reduce((s, e) => s + Math.max(0, e.mida), 0);
  $('v-sub').textContent = r.xifrat && !fitxers.length ? T_('Protegit amb contrasenya')
    : `${fitxers.length === 1 ? T_('1 arxiu') : T_('{n} arxius', { n: fitxers.length })}${total > 0 ? ' · ' + T_('{a} descomprimit', { a: mida(total) }) : ''}${r.xifrat ? ' · 🔒' : ''}`;
  $('v-cos').innerHTML = `<div class="v-zip">
    <div class="seccio" style="padding:14px"><button type="button" class="primari gros" id="v-extreu" style="width:100%"><svg class="ic"><use href="#i-extreu"/></svg>
      ${esc(T_('Extreu a la carpeta «{n}»', { n: nomExtraccio(a.nom) }))}</button>
      ${r.xifrat ? `<p class="suau petit" style="text-align:center">🔒 ${esc(T_('Té contrasenya: te la demanarà en extreure’l.'))}</p>` : ''}</div>
    <ul class="llista">${r.entrades.filter((e) => !e.dir).slice(0, 3000).map((e) => {
      const nom = e.nom.split('/').pop(), dir = e.nom.includes('/') ? e.nom.slice(0, e.nom.lastIndexOf('/')) : '';
      return `<li class="fila"><div class="mini">${A.icona({ nom, dir: false })}</div><div class="txt"><div class="nom">${esc(nom)}</div>
        <div class="det">${esc([dir, e.mida >= 0 ? mida(e.mida) : ''].filter(Boolean).join(' · '))}</div></div></li>`;
    }).join('')}</ul>
    ${r.total > 3000 ? `<p class="suau petit" style="text-align:center">${esc(T_('… i {n} més', { n: r.total - 3000 }))}</p>` : ''}</div>`;
  $('v-extreu').onclick = async () => {
    const res = await A.extreu(a);
    if (res && !res.cancelat) { await tanca(); A.ves({ tipus: 'carpeta', cami: res.cami }); }
  };
}

// ---------------------------------------------------------------- PDF, APK i la resta
async function obrePdf(a) {
  if (!NATIU) return visorGeneric(a, T_('Al mòbil, els PDF s\'obren amb Xoriguer PDF (o amb el lector que tinguis).'));
  try {
    if (await fs.teApp(PDF_PAQUET)) { await fs.obre(a.cami, { paquet: PDF_PAQUET }); return; }
    await fs.obre(a.cami);
  } catch (e) {
    if (e.code !== 'CAP_APP') { A.error(e); return; }
    const v = await A.dialeg({ titol: T_('Cal un lector de PDF'), html: `<p>${esc(T_("No tens cap app per obrir PDF. Xoriguer PDF és gratuïta, sense anuncis, i també serveix per signar, omplir formularis i ajuntar documents."))}</p>`,
      botons: [{ text: T_('Ara no'), valor: null, classe: 'discret' }, { text: T_('Baixa Xoriguer PDF'), valor: 'si', classe: 'primari' }] });
    if (v === 'si') window.open(PDF_APK, '_blank');
  }
}

async function obreExtern(a, { generic } = {}) {
  try { await fs.obre(a.cami); } catch (e) {
    if (generic) visorGeneric(a, e.code === 'CAP_APP' ? T_("No hi ha cap app al mòbil que pugui obrir aquest tipus d'arxiu.") : e.code === 'DEMO' ? T_("A la demostració no es poden obrir arxius amb altres apps.") : '');
    else A.error(e);
  }
}

function visorGeneric(a, text = '') {
  obreCaixa(a, mida(a.mida));
  $('v-cos').innerHTML = `<div class="v-generic">${A.icona(a)}<h2 style="margin-top:12px;word-break:break-word">${esc(a.nom)}</h2>
    <p class="suau">${esc(mida(a.mida))} · ${esc(data(a.mod, true))}</p>${text ? `<p>${esc(text)}</p>` : ''}
    <div class="botons">
      <button type="button" class="primari" id="vg-obre"><svg class="ic"><use href="#i-obre"/></svg>${esc(T_('Obre amb…'))}</button>
      ${tipus(a) !== 'apk' ? `<button type="button" id="vg-text"><svg class="ic"><use href="#i-reanomena"/></svg>${esc(T_('Obre com a text'))}</button>` : ''}
      <button type="button" id="vg-comp"><svg class="ic"><use href="#i-comparteix"/></svg>${esc(T_('Comparteix'))}</button>
      <button type="button" id="vg-prop"><svg class="ic"><use href="#i-info"/></svg>${esc(T_('Propietats'))}</button></div></div>`;
  $('vg-obre').onclick = () => A.obreAmb(a);
  botoDesaCopia(a);
  const t = $('vg-text'); if (t) t.onclick = () => { netejaActual(); visorText(a); };
  $('vg-comp').onclick = () => A.comparteix([a]);
  $('vg-prop').onclick = () => A.propietats([a]);
}

