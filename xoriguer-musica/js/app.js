// Xoriguer Música — arrencada i interfície del reproductor.
import { $, T_, esc, ic, temps, llegeix, desa, dialeg, avis, plural, tancaDalt, hiHaObert, tancaMenus } from './util.js';
import * as BI from './biblioteca.js';
import { B, nomArtista, nomAlbum } from './biblioteca.js';
import * as RP from './reproductor.js';
import * as PL from './plataforma.js';
import * as V from './vistes.js';
import { segueixColor } from './color.js';
import { lliscar, acaba as acabaGir } from './gir.js';

export const VERSIO = '1.5.0';
const URL_VERSIONS = 'https://xoriguer.dev/versions/musica/versio.json';
const op = () => llegeix('opcions', {});
const posaOp = (k, v) => { const o = op(); o[k] = v; desa('opcions', o); };
const I18N = window.I18N;

// ---------------- idioma ----------------
function posaIdioma(pref) {
  const l = I18N.posa(pref || '');
  document.documentElement.lang = l;
}

// ---------------- reproductor: interfície ----------------
let arrossegantTemps = false;
const iconaPlay = (b, sona) => { b.querySelector('use').setAttribute('href', sona ? '#i-pausa' : '#i-play'); b.title = sona ? T_('Pausa') : T_('Reprodueix'); };
const posaV = (inp, v) => { inp.style.setProperty('--v', (v * 100).toFixed(2) + '%'); };

function pintaCanco(c) {
  $('repro').hidden = !c;
  if (!c) return;
  const car = V.htmlCaratula(c, 160, 'petita');
  $('repro-car').outerHTML = car.replace('class="caratula petita"', 'class="caratula petita" id="repro-car"');
  $('repro-titol').textContent = c.titol;
  $('repro-artista').textContent = nomArtista(c.artista);
  $('ara-car').outerHTML = V.htmlCaratula(c, 512, 'gran').replace('class="caratula gran"', 'class="caratula gran" id="ara-car"');
  $('ara-titol').textContent = c.titol;
  $('ara-artista').textContent = [nomArtista(c.artista), c.album].filter(Boolean).join(' · ');
  $('ara-de').textContent = RP.R.de || c.album || '';
  $('mini-car').outerHTML = V.htmlCaratula(c, 512).replace('class="caratula "', 'class="caratula" id="mini-car"');
  $('mini-titol').textContent = c.titol;
  $('mini-artista').textContent = nomArtista(c.artista);
  pintaCor();
  colorDe(c);
  PL.ESC?.titol(`${c.titol}${c.artista ? ' — ' + c.artista : ''} · Xoriguer Música`);
  if (!document.hidden) document.title = `${c.titol} · Xoriguer Música`;
  V.refrescaLlista();
  if (!$('ara').hidden) { pintaCua(); carregaLletra(); }
}
function pintaCor() {
  const c = RP.actual();
  const p = c && BI.esPreferida(c.k);
  for (const id of ['repro-cor', 'ara-cor']) {
    const b = $(id);
    b.querySelector('use').setAttribute('href', p ? '#i-cor-ple' : '#i-cor');
    b.classList.toggle('on', !!p);
    b.title = p ? T_('Treu de preferides') : T_('Afegeix a preferides');
  }
}
function pintaEstat() {
  const s = RP.sona();
  for (const id of ['b-play', 'ara-play', 'mini-play']) iconaPlay($(id), s);
  document.body.classList.toggle('pausat', !s);
  if (s && !$('ara').hidden) visualitza();
}
function pintaTemps() {
  const t = RP.posicio() || RP.tPendentDe(), d = RP.totalTemps();
  const f = d ? Math.min(1, t / d) : 0;
  $('repro-prog').firstChild.style.width = (f * 100) + '%';
  $('repro').style.setProperty('--p', (f * 360).toFixed(1) + 'deg');      // cercle de llum del botó (estil del launcher)
  if (!arrossegantTemps) {
    for (const id of ['t-barra', 'ara-barra', 'mini-barra']) { const b = $(id); b.value = Math.round(f * 1000); posaV(b, f); }
    $('t-ara').textContent = $('ara-t').textContent = temps(t);
  }
  $('t-total').textContent = $('ara-total').textContent = temps(d);
  PL.ESC?.progres(d && RP.sona() ? f : -1);
  if (lletraSincro) marcaLletra(t);
}
function pintaMode() {
  const R = RP.R;
  for (const id of ['b-aleatori', 'ara-aleatori']) { $(id).classList.toggle('on', R.aleatori); $(id).title = R.aleatori ? T_('Aleatori: activat') : T_('Aleatori'); }
  for (const id of ['b-repeteix', 'ara-repeteix']) {
    const b = $(id);
    b.classList.toggle('on', R.repeteix !== 'no');
    b.querySelector('use').setAttribute('href', R.repeteix === 'una' ? '#i-repeteix-u' : '#i-repeteix');
    b.title = { no: T_('Repeteix'), tot: T_('Repeteix-les totes'), una: T_('Repeteix aquesta') }[R.repeteix];
  }
  $('ara-vel').textContent = R.velocitat !== 1 ? String(R.velocitat).replace('.', ',') + '×' : '';
  $('ara-b-vel').classList.toggle('on', R.velocitat !== 1);
  $('ara-b-eq').classList.toggle('on', RP.EQ.actiu);
  $('b-eq').classList.toggle('on', RP.EQ.actiu);
}
function pintaVolum() {
  const v = RP.R.mut ? 0 : RP.R.volum;
  $('volum').value = Math.round(v * 100);
  posaV($('volum'), v);
  $('b-mut').querySelector('use').setAttribute('href', v === 0 ? '#i-mut' : '#i-volum');
}
function pintaSon() {
  const s = RP.son;
  const on = s.fi || s.alFinal;
  $('ara-b-son').classList.toggle('on', !!on);
  $('ara-son').textContent = s.alFinal ? T_('final') : s.fi ? temps(RP.restaSon()) : '';
}
setInterval(() => { if (RP.son.fi && !document.hidden) pintaSon(); }, 1000);

/** Color dominant de la caràtula per al fons de «Ara sona». */
function colorDe(c) {
  const url = PL.caratula(c, 160);
  const posa = (rgb) => {
    document.documentElement.style.setProperty('--color-car', rgb);
    $('ara-fons').style.backgroundImage = url && op().caratules !== false ? `url("${PL.caratula(c, 512)}")` : '';
  };
  if (!url || op().caratules === false) { posa('255, 168, 46'); return; }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 24;
      const x = cv.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, 24, 24);
      const d = x.getImageData(0, 0, 24, 24).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) {
        const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
        const sat = mx - mn;
        if (mx < 40 || mn > 225) continue;
        const w = 1 + sat / 20;
        r += d[i] * w; g += d[i + 1] * w; b += d[i + 2] * w; n += w;
      }
      if (!n) { posa('255, 168, 46'); return; }
      posa(`${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)}`);
    } catch { posa('255, 168, 46'); }
  };
  img.onerror = () => posa('255, 168, 46');
  img.src = url;
}

// ---------------- Ara sona ----------------
function obreAra(panell) {
  if (!RP.actual()) return;
  const a = $('ara');
  const obria = a.hidden;
  a.hidden = false;
  if (obria) history.pushState({ ara: 1 }, '');
  if (panell) mostraPanell(panell, true);
  else if (window.matchMedia('(min-width: 900px)').matches) mostraPanell(panellActiu || 'cua');
  pintaCua();
  carregaLletra();
  visualitza();
}
function tancaAra() {
  if ($('ara').hidden) return false;
  $('ara').hidden = true;
  $('ara').classList.remove('panell-obert');
  return true;
}
V.posaTancaAra(() => { if (!$('ara').hidden) history.back(); });
let panellActiu = 'cua';
function mostraPanell(p, obre) {
  const a = $('ara');
  const ample = window.matchMedia('(min-width: 900px)').matches;
  if (!ample && a.classList.contains('panell-obert') && panellActiu === p && !obre) { a.classList.remove('panell-obert'); return; }
  panellActiu = p;
  a.classList.add('panell-obert');
  document.querySelectorAll('.pestanyes button').forEach((b) => b.classList.toggle('actiu', b.dataset.p === p));
  $('p-cua').hidden = p !== 'cua';
  $('p-lletra').hidden = p !== 'lletra';
  $('ara-b-cua').classList.toggle('on', p === 'cua');
  $('ara-b-lletra').classList.toggle('on', p === 'lletra');
  if (p === 'cua') pintaCua(true);
  if (p === 'lletra') carregaLletra();
}

// cua
function pintaCua(desplaca) {
  const p = $('p-cua');
  if ($('ara').hidden || p.hidden) return;
  const R = RP.R;
  const ini = Math.max(0, R.pos - 30), fi = Math.min(R.cua.length, R.pos + 400);
  const items = R.cua.slice(ini, fi);
  const cs = items.map((x) => BI.cerca(x.k));
  p.innerHTML = `<div class="vista-cap" style="padding:12px 12px 6px"><h2 style="margin:0;flex:1">${esc(T_('Cua'))}</h2>
    <span class="compte">${esc(plural(R.cua.length, 'cançó', 'cançons'))}</span>
    <div class="accions"><button class="ic-boto" id="cua-desa" title="${esc(T_('Desa com a llista'))}">${ic('desa')}</button>
    <button class="ic-boto" id="cua-buida" title="${esc(T_('Buida la cua'))}">${ic('esborra')}</button></div></div><div id="cua-ll"></div>`;
  const ll = $('cua-ll');
  ll.className = 'llista normal';
  ll.innerHTML = cs.map((c, j) => {
    if (!c) return '<div class="fila" style="display:none"></div>';
    const i = ini + j;
    const s = i === R.pos;
    return `<div class="fila${s ? ' sona' : ''}${i < R.pos ? ' passada' : ''}" data-i="${i}">
      <span class="nansa">${ic('arrossega')}</span>${V.htmlCaratula(c, 160)}
      <div class="t"><b data-no-t>${esc(c.titol)}</b><small data-no-t>${esc(nomArtista(c.artista))}</small></div>
      ${s ? '<span class="ona"><i></i><i></i><i></i></span>' : `<span class="dur">${c.durada ? temps(c.durada) : ''}</span>`}
      <button class="ic-boto" data-mes title="${esc(T_('Més'))}">${ic('mes')}</button></div>`;
  }).join('');
  ll.onclick = (e) => {
    const f = e.target.closest('.fila');
    if (!f || e.target.closest('.nansa')) return;
    const i = +f.dataset.i;
    if (e.target.closest('[data-mes]')) { V.menuCanco(BI.cerca(R.cua[i].k), e, { cua: i }); return; }
    if (i === R.pos) RP.alterna(); else RP.salta(i);
  };
  ll.oncontextmenu = (e) => { const f = e.target.closest('.fila'); if (f) { e.preventDefault(); V.menuCanco(BI.cerca(R.cua[+f.dataset.i].k), e, { cua: +f.dataset.i }); } };
  V.arrossegable(ll, (de, a) => RP.mou(ini + de, ini + a));
  $('cua-buida').onclick = () => { RP.buidaCua(); avis(T_('Cua buidada')); };
  $('cua-desa').onclick = async () => {
    const { demanaText } = await import('./util.js');
    const nom = await demanaText(T_('Desa com a llista'), RP.R.de || T_('La meva cua'), T_('Desa'));
    if (!nom) return;
    BI.creaLlista(nom, R.cua.map((x) => x.k));
    avis(T_('Llista «{n}» creada', { n: nom }));
  };
  if (desplaca !== false) {
    const act = ll.querySelector('.fila.sona');
    if (act) p.scrollTop = Math.max(0, act.offsetTop - 70);
  }
}

// lletres
let lletraDe = null, lletraSincro = null;
function parseLrc(txt) {
  const out = [];
  let teTemps = false;
  for (const linia of txt.split(/\r?\n/)) {
    const tags = [...linia.matchAll(/\[(\d{1,3}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)];
    const text = linia.replace(/\[[^\]]*\]/g, '').trim();
    if (tags.length) {
      teTemps = true;
      for (const m of tags) out.push({ t: +m[1] * 60 + parseFloat(m[2].replace(':', '.')), text });
    }
  }
  if (!teTemps) return null;
  return out.sort((a, b) => a.t - b.t);
}
function mostraLletra(l, c) {
  const p = $('p-lletra');
  lletraSincro = null;
  if (!l || (!l.text && !l.sincro)) {
    p.innerHTML = `<div class="lletra-buida">${ic('lletra', 'ic-gegant')}<p>${esc(T_('No hi ha la lletra d\'aquesta cançó.'))}</p>
      ${navigator.onLine !== false ? `<button id="lletra-busca">${ic('globus')}<span>${esc(T_('Busca-la a Internet'))}</span></button>
      <p class="petit suau" style="margin-top:10px">${esc(T_('Es consulta lrclib.net amb el títol i l\'artista.'))}</p>` : ''}</div>`;
    $('lletra-busca')?.addEventListener('click', () => buscaLletraInternet(c, true));
    return;
  }
  const sincro = l.sincro || (l.text && parseLrc(l.text));
  if (sincro && sincro.length) {
    lletraSincro = sincro;
    p.innerHTML = `<div class="lletra sincro" data-no-t>${sincro.map((x, i) => `<p data-i="${i}">${esc(x.text || '♪')}</p>`).join('')}</div>`;
    p.querySelector('.lletra').onclick = (e) => { const x = e.target.closest('p'); if (x) RP.salt(sincro[+x.dataset.i].t); };
    darreraLinia = -1;
    marcaLletra(RP.posicio());
  } else {
    p.innerHTML = `<div class="lletra" data-no-t>${esc(l.text)}</div>`;
  }
}
let darreraLinia = -1;
function marcaLletra(t) {
  if (!lletraSincro || $('p-lletra').hidden || $('ara').hidden) return;
  let i = -1;
  for (let k = 0; k < lletraSincro.length; k++) { if (lletraSincro[k].t <= t + 0.25) i = k; else break; }
  if (i === darreraLinia) return;
  darreraLinia = i;
  const ps = $('p-lletra').querySelectorAll('.lletra p');
  ps.forEach((p, k) => { p.classList.toggle('actual', k === i); p.classList.toggle('passada', k < i); });
  if (ps[i]) $('p-lletra').scrollTo({ top: ps[i].offsetTop - $('p-lletra').clientHeight * 0.35, behavior: 'smooth' });
}
async function carregaLletra() {
  const c = RP.actual();
  if (!c || $('ara').hidden) return;
  if (lletraDe === c.k && $('p-lletra').innerHTML) return;
  lletraDe = c.k;
  $('p-lletra').innerHTML = `<div class="lletra-buida">${esc(T_('Carregant…'))}</div>`;
  const desades = llegeix('lletres', {});
  let l = desades[c.k] || null;
  if (!l && PL.ESC && c.cami) { try { l = await PL.ESC.lletra(c.cami); } catch { l = null; } }
  if (lletraDe !== c.k) return;
  if (!l && op().lletraAuto) { buscaLletraInternet(c, false); return; }
  mostraLletra(l, c);
}
async function buscaLletraInternet(c, manual) {
  $('p-lletra').innerHTML = `<div class="lletra-buida">${esc(T_('Buscant…'))}</div>`;
  try {
    const q = new URLSearchParams({ track_name: c.titol, artist_name: c.artista || '' });
    if (c.album) q.set('album_name', c.album);
    if (c.durada) q.set('duration', Math.round(c.durada));
    let r = await fetch('https://lrclib.net/api/get?' + q, { headers: { 'Lrclib-Client': 'Xoriguer Musica ' + VERSIO } });
    let j = r.ok ? await r.json() : null;
    if (!j) {
      r = await fetch('https://lrclib.net/api/search?' + new URLSearchParams({ track_name: c.titol, artist_name: c.artista || '' }));
      const ll = r.ok ? await r.json() : [];
      j = ll.find((x) => x.syncedLyrics) || ll[0] || null;
    }
    const l = j && (j.syncedLyrics || j.plainLyrics) ? { text: j.syncedLyrics || j.plainLyrics } : null;
    if (l) {
      const d = llegeix('lletres', {});
      d[c.k] = l;
      const ks = Object.keys(d);
      if (ks.length > 400) delete d[ks[0]];
      desa('lletres', d);
    }
    if (lletraDe !== c.k) return;
    mostraLletra(l, c);
    if (!l && manual) avis(T_("No s'ha trobat la lletra"));
  } catch {
    if (lletraDe === c.k) mostraLletra(null, c);
    if (manual) avis(T_("No s'ha pogut connectar. Tens connexió a Internet?"));
  }
}

// visualitzador
let visualOn = false;
function visualitza() {
  const cv = $('visual');
  const vol = op().visual ?? PL.tipus !== 'android';
  cv.hidden = !vol;
  if (!vol || visualOn || $('ara').hidden) return;
  const an = RP.analitzador(true);
  if (!an) { cv.hidden = true; return; }
  visualOn = true;
  const dades = new Uint8Array(an.frequencyBinCount);
  const x = cv.getContext('2d');
  const pas = () => {
    if ($('ara').hidden || document.hidden || !RP.sona() || cv.hidden) { visualOn = false; x.clearRect(0, 0, cv.width, cv.height); return; }
    const w = cv.clientWidth * devicePixelRatio, h = cv.clientHeight * devicePixelRatio;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    an.getByteFrequencyData(dades);
    x.clearRect(0, 0, w, h);
    const n = 48, bw = w / n;
    const gr = x.createLinearGradient(0, h, 0, 0);
    const viu = 'mat' in document.documentElement.dataset && document.documentElement.style.getPropertyValue('--viu-rgb');      // «Mat»: un sol color
    gr.addColorStop(0, viu ? `rgba(${viu},.85)` : 'rgba(242,101,15,.85)'); gr.addColorStop(1, viu ? `rgba(${viu},.25)` : 'rgba(255,168,46,.25)');
    x.fillStyle = gr;
    for (let i = 0; i < n; i++) {
      const k = Math.floor(Math.pow(i / n, 1.6) * (dades.length * 0.8));
      const v = dades[k] / 255;
      const bh = Math.max(2, v * v * h);
      x.fillRect(i * bw + bw * 0.18, h - bh, bw * 0.64, bh);
    }
    requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
}

// ---------------- equalitzador ----------------
function dialegEQ() {
  const E = RP.EQ;
  const nomF = (f) => (f >= 1000 ? f / 1000 + 'k' : String(f));
  dialeg({
    titol: T_('Equalitzador'), ample: true, full: true,
    html: `<div class="opcio"><div class="t"><b>${esc(T_('Activa l\'equalitzador'))}</b></div><label class="interruptor"><input type="checkbox" id="eq-on" ${E.actiu ? 'checked' : ''}><i></i></label></div>
      <div id="eq-cos" class="${E.actiu ? '' : 'eq-desactivat'}">
        <div class="eq-presets" id="eq-presets">${Object.keys(RP.PRESETS).map((p) => `<button data-p="${esc(p)}" class="${E.preset === p ? 'on' : ''}">${esc(T_(p))}</button>`).join('')}</div>
        <div class="eq-bandes">${RP.BANDES.map((f, i) => `<div class="eq-banda"><b id="eq-v${i}">${E.bandes[i] > 0 ? '+' : ''}${E.bandes[i]}</b>
          <input type="range" class="lliscador" min="-12" max="12" step="1" value="${E.bandes[i]}" data-b="${i}" aria-label="${nomF(f)} Hz"><span>${nomF(f)}</span></div>`).join('')}</div>
        <div class="eq-extres">
          <div class="opcio"><div class="t"><b>${esc(T_('Preamplificador'))}</b><small id="eq-pre-v">${E.preamp} dB</small></div><input type="range" class="lliscador" id="eq-pre" min="-12" max="6" step="1" value="${E.preamp}"></div>
          <div class="opcio"><div class="t"><b>${esc(T_('Balanç'))}</b><small id="eq-bal-v"></small></div><input type="range" class="lliscador" id="eq-bal" min="-1" max="1" step="0.05" value="${E.balanc}"></div>
          <div class="opcio"><div class="t"><b>${esc(T_('Iguala el volum'))}</b><small>${esc(T_('Les cançons fluixes i les fortes sonen més semblants.'))}</small></div><label class="interruptor"><input type="checkbox" id="eq-ig" ${E.iguala ? 'checked' : ''}><i></i></label></div>
        </div>
      </div>
      ${PL.tipus === 'android' ? `<p class="petit suau">${esc(T_("Si amb l'equalitzador activat la música s'atura amb la pantalla apagada, desactiva'l."))}</p>` : ''}`,
    accions: [{ text: T_('Fet'), valor: 'ok', primari: true }],
    alObrir: (cos) => {
      const balTxt = () => { cos.querySelector('#eq-bal-v').textContent = Math.abs(E.balanc) < 0.03 ? T_('Centre') : E.balanc < 0 ? T_('Esquerra {n} %', { n: Math.round(-E.balanc * 100) }) : T_('Dreta {n} %', { n: Math.round(E.balanc * 100) }); };
      const pintaV = () => cos.querySelectorAll('input[type=range]').forEach((r) => posaV(r, (r.value - r.min) / (r.max - r.min)));
      balTxt(); pintaV();
      cos.querySelector('#eq-on').onchange = (e) => { E.actiu = e.target.checked; cos.querySelector('#eq-cos').className = E.actiu ? '' : 'eq-desactivat'; RP.aplicaEQ(); pintaMode(); };
      cos.querySelector('#eq-presets').onclick = (e) => {
        const b = e.target.closest('[data-p]');
        if (!b) return;
        E.preset = b.dataset.p;
        E.bandes = [...RP.PRESETS[E.preset]];
        cos.querySelectorAll('[data-b]').forEach((r, i) => { r.value = E.bandes[i]; cos.querySelector('#eq-v' + i).textContent = (E.bandes[i] > 0 ? '+' : '') + E.bandes[i]; });
        cos.querySelectorAll('#eq-presets button').forEach((x) => x.classList.toggle('on', x === b));
        pintaV(); RP.aplicaEQ();
      };
      cos.querySelectorAll('[data-b]').forEach((r) => {
        r.oninput = () => {
          const i = +r.dataset.b;
          E.bandes[i] = +r.value;
          E.preset = '';
          cos.querySelector('#eq-v' + i).textContent = (r.value > 0 ? '+' : '') + r.value;
          cos.querySelectorAll('#eq-presets button').forEach((x) => x.classList.remove('on'));
          pintaV(); RP.aplicaEQ();
        };
      });
      cos.querySelector('#eq-pre').oninput = (e) => { E.preamp = +e.target.value; cos.querySelector('#eq-pre-v').textContent = E.preamp + ' dB'; pintaV(); RP.aplicaEQ(); };
      cos.querySelector('#eq-bal').oninput = (e) => { E.balanc = +e.target.value; balTxt(); pintaV(); RP.aplicaEQ(); };
      cos.querySelector('#eq-ig').onchange = (e) => { E.iguala = e.target.checked; RP.aplicaEQ(); };
    },
  });
}

// ---------------- temporitzador i velocitat ----------------
function dialegSon() {
  const s = RP.son;
  const mins = [5, 10, 15, 20, 30, 45, 60, 90, 120];
  dialeg({
    titol: T_('Temporitzador per dormir'), full: true,
    html: `<p class="suau">${s.fi ? esc(T_('La música s\'aturarà d\'aquí a {t}.', { t: temps(RP.restaSon()) })) : s.alFinal ? esc(T_('La música s\'aturarà en acabar aquesta cançó.')) : esc(T_('La música s\'apagarà a poc a poc i s\'aturarà.'))}</p>
      <div class="graella-son">${mins.map((m) => `<button data-m="${m}" class="${s.minuts === m && s.fi ? 'on' : ''}">${m < 60 ? m + ' min' : m / 60 + ' h'}</button>`).join('')}</div>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button data-m="final" class="${s.alFinal ? 'on' : ''}" style="flex:1">${ic('nota')}<span>${esc(T_('En acabar la cançó'))}</span></button>
      ${s.fi || s.alFinal ? `<button data-m="0" class="perill" style="flex:1">${ic('tanca')}<span>${esc(T_('Desactiva'))}</span></button>` : ''}</div>`,
    alObrir: (cos, tanca) => cos.querySelectorAll('[data-m]').forEach((b) => {
      b.onclick = () => {
        const m = b.dataset.m === 'final' ? 'final' : +b.dataset.m;
        RP.posaSon(m);
        tanca('ok');
        avis(m === 0 ? T_('Temporitzador desactivat') : m === 'final' ? T_("S'aturarà en acabar la cançó") : T_("S'aturarà d'aquí a {n} min", { n: m }));
      };
    }),
  });
}
function dialegVelocitat() {
  const vs = [0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
  dialeg({
    titol: T_('Velocitat'), full: true,
    html: `<div class="graella-son">${vs.map((v) => `<button data-v="${v}" class="${RP.R.velocitat === v ? 'on' : ''}">${String(v).replace('.', ',')}×</button>`).join('')}</div>
      <div class="opcio"><div class="t"><b id="vel-v" data-no-t>${String(RP.R.velocitat).replace('.', ',')}×</b><small>${esc(T_('El to de la veu no canvia.'))}</small></div>
      <input type="range" class="lliscador" id="vel-r" min="0.5" max="2" step="0.05" value="${RP.R.velocitat}"></div>`,
    alObrir: (cos, tanca) => {
      const r = cos.querySelector('#vel-r');
      posaV(r, (r.value - 0.5) / 1.5);
      cos.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => { RP.posaVelocitat(+b.dataset.v); tanca('ok'); }; });
      r.oninput = () => { RP.posaVelocitat(+r.value); cos.querySelector('#vel-v').textContent = String(RP.R.velocitat).replace('.', ',') + '×'; posaV(r, (r.value - 0.5) / 1.5); };
    },
  });
}
function menuAra(e) {
  const c = RP.actual();
  if (!c) return;
  V.menuCanco(c, e, {});
}

// ---------------- biblioteca ----------------
let carregant = false;
async function carregaBiblioteca(manual) {
  if (carregant) return;
  if (PL.tipus === 'web') { V.renderitza(); return; }
  carregant = true;
  const o = op();
  try {
    if (PL.tipus === 'android' && !(await PL.permis(true))) { carregant = false; V.renderitza(); return; }
    if (manual || !B.cancons.length) mostraCarregant();
    const cs = await PL.carrega({ carpetes: o.carpetes, totsAudios: o.totsAudios });
    BI.posa(cs);
    RP.depura();
    if (PL.tipus === 'escriptori') desaCau(cs);
    if (manual) avis(T_('Biblioteca al dia: {n}', { n: plural(cs.length, 'cançó', 'cançons') }));
  } catch (e) {
    console.error(e);
    avis(T_("No s'ha pogut llegir la música"));
  }
  carregant = false;
  V.renderitza();
  if (!RP.actual()) recuperaSiCal();
}
function desaCau(cs) {
  // a l'escriptori, per mostrar-la de seguida en obrir (l'escaneig es fa després)
  const lleuger = cs.map(({ _q, ...x }) => x);
  if (!desa('bib', lleuger)) desa('bib', null);
}
let recuperat = false;
function recuperaSiCal() {
  if (recuperat || !B.cancons.length) return;
  recuperat = true;
  RP.recupera();
}
let progresEsc = null;
function mostraCarregant() {
  const c = $('contingut');
  c.innerHTML = `<div class="buit">${ic('nota', 'ic-gegant')}<h2>${esc(T_('Llegint la teva música…'))}</h2>
    <p id="carrega-txt">${esc(T_('Un moment.'))}</p><div class="progres"><i id="carrega-barra"></i></div></div>`;
  progresEsc = (p) => {
    const t = $('carrega-txt'), b = $('carrega-barra');
    if (t) t.textContent = T_('{f} de {t} fitxers', { f: p.fets.toLocaleString(), t: p.total.toLocaleString() });
    if (b) b.style.width = (p.total ? (p.fets / p.total) * 100 : 0) + '%';
  };
}
PL.ESC?.onProgresEscaneig((p) => progresEsc?.(p));

/** Pantalla quan no hi ha música. */
V.posaPantallaBuida((c) => {
  const d = document.createElement('div');
  d.className = 'buit';
  if (PL.tipus === 'android') {
    d.innerHTML = `${ic('nota', 'ic-gegant')}<h2>${esc(T_('Benvingut a Xoriguer Música'))}</h2>
      <p>${esc(T_("Per mostrar les teves cançons, l'app necessita permís per llegir la música del mòbil. No es puja res enlloc."))}</p>
      <div class="botons"><button class="primari" id="b-permis">${ic('nota')}<span>${esc(T_('Dona permís i busca la música'))}</span></button></div>`;
    c.appendChild(d);
    $('b-permis').onclick = async () => {
      if (await PL.permis(false)) carregaBiblioteca(true);
      else avis(T_("Sense permís no es pot llegir la música. Pots donar-lo a Ajustos del mòbil → Aplicacions → Xoriguer Música → Permisos."), { ms: 7000 });
    };
    PL.permis(true).then((ok) => { if (ok && !carregant) d.querySelector('p').textContent = T_("No s'ha trobat música al mòbil. Copia cançons a la carpeta Música i torna a buscar."); });
  } else if (PL.tipus === 'escriptori') {
    d.innerHTML = `${ic('carpeta', 'ic-gegant')}<h2>${esc(T_('No hi ha música'))}</h2>
      <p>${esc(T_('No hi ha cançons a les carpetes triades. Afegeix la carpeta on tens la música.'))}</p>
      <div class="botons"><button class="primari" id="b-afegeix-carp">${ic('carpeta')}<span>${esc(T_('Afegeix una carpeta'))}</span></button>
      <button id="b-obre-f">${ic('fitxer')}<span>${esc(T_('Obre fitxers'))}</span></button></div>`;
    c.appendChild(d);
    $('b-afegeix-carp').onclick = afegeixCarpeta;
    $('b-obre-f').onclick = obreFitxersEscriptori;
  } else {
    d.innerHTML = `${ic('nota', 'ic-gegant')}<h2>${esc(T_('Benvingut a Xoriguer Música'))}</h2>
      <p>${esc(T_("Tria les cançons o la carpeta de música. Es reprodueixen al teu aparell: no es puja res enlloc."))}</p>
      <div class="botons"><button class="primari" id="b-web-carp">${ic('carpeta')}<span>${esc(T_('Tria una carpeta'))}</span></button>
      <button id="b-web-f">${ic('fitxer')}<span>${esc(T_('Tria fitxers'))}</span></button></div>
      <p class="petit" style="margin-top:16px">${esc(T_("També pots arrossegar-hi fitxers. Per tenir la biblioteca sempre a punt, instal·la l'app per a Windows o Android."))}</p>`;
    c.appendChild(d);
    $('b-web-carp').onclick = () => $('carpeta-web').click();
    $('b-web-f').onclick = () => $('fitxers').click();
  }
});

async function afegeixCarpeta() {
  const noves = await PL.ESC.triaCarpetes();
  if (!noves.length) return false;
  const o = op();
  const ara = o.carpetes && o.carpetes.length ? o.carpetes : [await PL.ESC.carpetaMusica()];
  posaOp('carpetes', [...new Set([...ara, ...noves])]);
  await carregaBiblioteca(true);
  return true;
}
async function obreFitxersEscriptori() {
  const f = await PL.ESC.triaFitxers();
  if (f.length) obreExterns(f);
}
/** Fitxers oberts de fora (Obre amb..., arrossegats): sonen ara mateix. */
async function obreExterns(llista) {
  const cs = await PL.infoDe(llista);
  if (!cs.length) { avis(T_("No s'ha pogut obrir")); return; }
  const ext = llegeix('extres', []);
  for (const c of cs) {
    if (!B.perK.has(c.k)) {
      B.extres.set(c.k, c);
      if (!ext.find((x) => x.k === c.k)) ext.push(c);
    }
  }
  desa('extres', ext.slice(-200));
  recuperat = true;
  RP.reprodueix(cs.map((c) => c.k), 0, { aleatori: false, de: cs.length === 1 ? '' : T_('Fitxers oberts') });
}
function afegeixWeb(fitxers) {
  const cs = PL.deFitxers(fitxers);
  if (!cs.length) { avis(T_('No hi ha cap fitxer de música')); return; }
  BI.posa([...B.cancons, ...cs]);
  V.renderitza();
  if (!RP.actual()) RP.reprodueix(cs.map((c) => c.k), 0, { aleatori: false });
  avis(T_('Afegides: {n}', { n: plural(cs.length, 'cançó', 'cançons') }));
}

// ---------------- opcions ----------------
async function dialegOpcions() {
  const o = op();
  const carpetes = PL.ESC ? (o.carpetes && o.carpetes.length ? o.carpetes : [await PL.ESC.carpetaMusica()]) : [];
  const llengues = [['', T_('Automàtic (el del sistema)')], ['ca', 'Català'], ['es', 'Español'], ['fr', 'Français'], ['en', 'English']];
  const inter = (id, on, t, s = '') => `<div class="opcio"><div class="t"><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</div><label class="interruptor"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><i></i></label></div>`;
  const html = `
    <h3>${esc(T_('Idioma'))}</h3>
    <div class="opcio"><div class="t"><b>${esc(T_('Idioma'))}</b></div><select id="op-idioma" data-no-t>${llengues.map(([k, n]) => `<option value="${k}" ${(o.idioma || '') === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
    <h3>${esc(T_('Biblioteca'))}</h3>
    ${PL.ESC ? `<div class="petit suau">${esc(T_('Carpetes de música'))}</div>
      <div id="op-carpetes" data-no-t>${carpetes.map((c, i) => `<div class="carpeta-op">${ic('carpeta')}<span>${esc(c)}</span><button class="ic-boto petit" data-treu="${i}" title="${esc(T_('Treu'))}">${ic('tanca')}</button></div>`).join('')}</div>
      <button id="op-afegeix-carp" style="margin:6px 0">${ic('afegeix')}<span>${esc(T_('Afegeix una carpeta'))}</span></button>` : ''}
    ${PL.tipus === 'android' ? inter('op-tots', o.totsAudios, T_('Inclou tots els àudios'), T_('També notes de veu, àudios de WhatsApp i cançons molt curtes.')) : ''}
    ${PL.tipus !== 'web' ? `<div class="opcio"><div class="t"><b>${esc(T_('Torna a buscar la música'))}</b><small>${esc(plural(B.cancons.length, 'cançó', 'cançons'))}</small></div><button id="op-escaneja">${ic('actualitza')}<span>${esc(T_('Busca'))}</span></button></div>` : ''}
    ${inter('op-car', o.caratules !== false, T_('Mostra les caràtules'))}
    ${BI.nAmagades() ? `<div class="opcio"><div class="t"><b>${esc(T_('Cançons tretes de la biblioteca'))}</b><small>${esc(plural(BI.nAmagades(), 'cançó', 'cançons'))}</small></div><button id="op-amagades">${ic('ull')}<span>${esc(T_('Torna-les a mostrar'))}</span></button></div>` : ''}
    <h3>${esc(T_('Reproducció'))}</h3>
    <div class="opcio"><div class="t"><b>${esc(T_('Fosa entre cançons'))}</b><small id="op-fosa-v">${o.fosa ? T_('{n} s', { n: o.fosa }) : T_('No')}</small></div><input type="range" class="lliscador" id="op-fosa" min="0" max="12" step="1" value="${o.fosa || 0}"></div>
    ${inter('op-fpausa', o.fosaPausa !== false, T_('Suavitza en pausar i continuar'))}
    ${inter('op-gir', o.gir !== false, T_('Gir de full en canviar de pàgina'), T_('Com al launcher Full. Llisca amb el dit cap als costats per passar de pàgina.'))}
    ${inter('op-recorda', o.recordaPosicio !== false, T_('Recorda on ho vas deixar'), T_('En tornar a obrir l\'app, la cua i el punt de la cançó.'))}
    ${PL.NATIU ? inter('op-segueix', o.segueix !== false, T_('Segueix amb el disc següent'), T_('Quan s’acaba la cua, continua amb el disc que ve després.')) : ''}
    ${inter('op-anterior', o.anteriorReinicia === true, T_('Anterior: primer torna al principi'), T_('Si fa més de 3 s que sona, «anterior» torna a començar la cançó en lloc de passar a l’anterior.'))}
    ${inter('op-visual', o.visual ?? PL.tipus !== 'android', T_('Visualitzador a «Ara sona»'))}
    ${inter('op-lletra', !!o.lletraAuto, T_('Busca les lletres a Internet automàticament'), T_('A lrclib.net, amb el títol i l\'artista.'))}
    ${PL.ESC ? `<h3>${esc(T_('Dreceres de teclat'))}</h3><div class="dreceres">
      <kbd>${esc(T_('Espai'))}</kbd><span>${esc(T_('Reprodueix / pausa'))}</span><kbd>Ctrl → / Ctrl ←</kbd><span>${esc(T_('Següent / anterior'))}</span>
      <kbd>→ / ←</kbd><span>${esc(T_('Avança / retrocedeix 5 s'))}</span><kbd>↑ / ↓</kbd><span>${esc(T_('Volum'))}</span>
      <kbd>M</kbd><span>${esc(T_('Silencia'))}</span><kbd>S</kbd><span>${esc(T_('Aleatori'))}</span><kbd>R</kbd><span>${esc(T_('Repeteix'))}</span>
      <kbd>L</kbd><span>${esc(T_('Preferida'))}</span><kbd>Ctrl F</kbd><span>${esc(T_('Cerca'))}</span><kbd>Esc</kbd><span>${esc(T_('Tanca'))}</span></div>` : ''}
    <h3>${esc(T_('Actualitzacions'))}</h3>
    <p class="suau petit" data-no-t>Xoriguer Música ${VERSIO} · ${esc(PL.nomPlataforma())}</p>
    <button type="button" id="op-busca">${ic('actualitza')}<span>${esc(T_('Busca actualitzacions'))}</span></button>
    <p id="op-versio-res" class="petit" style="min-height:1.2em"></p>
    <h3>${esc(T_('Si alguna cosa no va bé'))}</h3>
    <div class="opcio"><div class="t"><b>${esc(T_('Registre de reproducció'))}</b><small>${esc(T_('Per què ha canviat de cançó o s’ha aturat. Fes-ne una captura i envia-la.'))}</small></div><button id="op-registre">${ic('info')}<span>${esc(T_('Mostra'))}</span></button></div>
    <h3>${esc(T_('Quant a'))}</h3>
    <p class="petit suau">${esc(T_('Reproductor de música gratuït, sense anuncis i sense comptes. La música i les dades es queden al teu aparell.'))}</p>`;
  await dialeg({
    titol: T_('Opcions'), html, accions: [{ text: T_('Tanca'), valor: 'ok', primari: true }],
    alObrir: (cos, tanca) => {
      cos.querySelectorAll('input[type=range]').forEach((r) => posaV(r, (r.value - r.min) / (r.max - r.min)));
      cos.querySelector('#op-idioma').onchange = (e) => { posaOp('idioma', e.target.value); tanca('ok'); location.reload(); };
      cos.querySelector('#op-afegeix-carp')?.addEventListener('click', async () => { tanca('ok'); await afegeixCarpeta(); });
      cos.querySelectorAll('[data-treu]').forEach((b) => {
        b.onclick = () => {
          const ll = carpetes.filter((_, i) => i !== +b.dataset.treu);
          posaOp('carpetes', ll);
          tanca('ok');
          carregaBiblioteca(true);
        };
      });
      cos.querySelector('#op-tots')?.addEventListener('change', (e) => { posaOp('totsAudios', e.target.checked); carregaBiblioteca(true); });
      cos.querySelector('#op-escaneja')?.addEventListener('click', () => { tanca('ok'); carregaBiblioteca(true); });
      cos.querySelector('#op-amagades')?.addEventListener('click', () => { const n = BI.nAmagades(); BI.mostraAmagades(); tanca('ok'); V.renderitza(); avis(T_('Tornen a ser a la biblioteca: {n}', { n: plural(n, 'cançó', 'cançons') })); });
      cos.querySelector('#op-car').onchange = (e) => { posaOp('caratules', e.target.checked); V.renderitza(); const c = RP.actual(); if (c) pintaCanco(c); };
      cos.querySelector('#op-fosa').oninput = (e) => { const v = +e.target.value; posaOp('fosa', v); cos.querySelector('#op-fosa-v').textContent = v ? T_('{n} s', { n: v }) : T_('No'); posaV(e.target, v / 12); };
      cos.querySelector('#op-fpausa').onchange = (e) => posaOp('fosaPausa', e.target.checked);
      cos.querySelector('#op-gir').onchange = (e) => posaOp('gir', e.target.checked);
      cos.querySelector('#op-recorda').onchange = (e) => posaOp('recordaPosicio', e.target.checked);
      if (cos.querySelector('#op-segueix')) cos.querySelector('#op-segueix').onchange = (e) => posaOp('segueix', e.target.checked);
      cos.querySelector('#op-anterior').onchange = (e) => posaOp('anteriorReinicia', e.target.checked);
      cos.querySelector('#op-visual').onchange = (e) => posaOp('visual', e.target.checked);
      cos.querySelector('#op-lletra').onchange = (e) => posaOp('lletraAuto', e.target.checked);
      cos.querySelector('#op-busca').onclick = () => buscaActualitzacio(true);
      cos.querySelector('#op-registre').onclick = () => { tanca('ok'); dialegRegistre(); };
    },
  });
}

// ---------------- registre de reproducció ----------------
function textRegistre() {
  const h = (ms) => new Date(ms).toLocaleTimeString('ca', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return RP.registre().slice(-120).reverse().map(([ms, que, t, d, cd, titol, extra, amagat]) =>
    `${h(ms)}  ${que}${extra ? ' (' + extra + ')' : ''}  ·  ${temps(t)} / ${temps(d)}${cd && Math.abs(cd - d) > 2 ? ' [' + temps(cd) + ']' : ''}  ·  ${titol}${amagat ? '  ·  🌙' : ''}`).join('\n');
}
function dialegRegistre() {
  const txt = textRegistre();
  dialeg({
    titol: T_('Registre de reproducció'), ample: true,
    html: `<p class="petit suau">${esc(T_('El més nou a dalt. 🌙 = amb la pantalla apagada o l’app al fons. Entre claudàtors, la durada que diu el fitxer si no coincideix.'))}</p>
      <pre data-no-t style="white-space:pre-wrap;font-size:.74rem;line-height:1.45;background:var(--fons-b);border:1px solid var(--linia);border-radius:10px;padding:10px;max-height:52vh;overflow:auto;user-select:text">${esc(txt || T_('Encara no hi ha res.'))}</pre>`,
    accions: [{ text: T_('Copia'), valor: 'copia' }, { text: T_('Tanca'), valor: 'ok', primari: true }],
  }).then((v) => {
    if (v !== 'copia') return;
    const fet = () => avis(T_('Copiat'));
    navigator.clipboard?.writeText(`Xoriguer Música ${VERSIO} · ${PL.nomPlataforma()}\n${txt}`).then(fet, () => avis(T_("No s'ha pogut copiar")));
  });
}

// ---------------- actualitzacions ----------------
function versioMesNova(a, b) {
  const pa = String(a).split(/[.\s-]/).map((x) => parseInt(x, 10) || 0), pb = String(b).split(/[.\s-]/).map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
}
async function buscaActualitzacio(manual) {
  const res = $('op-versio-res');
  const diu = (t) => { if (res && document.body.contains(res)) res.textContent = t; else if (manual && t) avis(t); };
  // app d'Android: s'actualitza sense reinstal·lar (xoriguer-actualitza.js)
  if (PL.NATIU && window.XActualitza?.natiu) { await window.XActualitza.comprova(manual, diu); return; }
  if (!PL.ESC && !PL.NATIU) {
    if (manual) {
      diu(T_("La web s'actualitza sola: quan l'obres amb connexió ja tens la darrera versió."));
      navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
    }
    return;
  }
  // automàtic: cada cop que s'obre l'app (i en tornar-hi si fa més d'una hora); «Més tard» val fins a la propera obertura
  if (!manual) {
    if (mirantVersio || Date.now() - darreraVersio < 3600e3) return;
    darreraVersio = Date.now();
  }
  mirantVersio = true;
  try { await buscaActualitzacioAra(manual, diu); } finally { mirantVersio = false; }
}
let mirantVersio = false, darreraVersio = 0;
async function buscaActualitzacioAra(manual, diu) {
  diu(T_('Comprovant…'));
  try {
    const txt = PL.ESC ? await PL.ESC.busca(URL_VERSIONS) : await (await fetch(URL_VERSIONS, { cache: 'no-store' })).text();
    const j = JSON.parse(txt);
    const pl = PL.ESC?.plataforma;
    const enllac = PL.NATIU ? j.apk : pl === 'linux' ? (j.linux || j.url) : pl === 'mac' ? (j.mac || j.url) : j.url;
    if (!j.versio || !versioMesNova(j.versio, VERSIO) || !enllac) { diu(T_('Ja tens la darrera versió ({v}).', { v: VERSIO })); return; }
    const v = await dialeg({
      titol: T_('Hi ha una versió nova'),
      html: `<p>${esc(T_('Hi ha la versió {v} de Xoriguer Música (tu tens la {a}).', { v: j.versio, a: VERSIO }))}</p><p class="suau petit">${esc(T_('Baixa-la i instal·la-la per sobre: no es perd res.'))}</p>`,
      accions: [{ text: T_('Més tard'), valor: 'tard' }, { text: T_('Baixa la versió nova'), valor: 'ok', primari: true }],
    });
    if (v === 'ok') { if (PL.ESC) PL.ESC.obreExtern(enllac); else window.open(enllac, '_blank'); }
    diu(T_('Hi ha la versió {v}.', { v: j.versio }));
  } catch { diu(T_("No s'ha pogut comprovar. Tens connexió a Internet?")); }
}

// ---------------- mode mini (escriptori) ----------------
function modeMini(v) {
  document.body.classList.toggle('mode-mini', v);
  $('mini').hidden = !v;
  PL.ESC?.mini(v);
}

// ---------------- esdeveniments ----------------
function connecta() {
  const R = RP.R;
  RP.on('canco', (c) => { pintaCanco(c); segueixDisc(c); });
  RP.on('estat', pintaEstat);
  RP.on('temps', pintaTemps);
  RP.on('mode', pintaMode);
  RP.on('volum', pintaVolum);
  RP.on('son', pintaSon);
  RP.on('cua', () => { pintaCua(false); if (!RP.actual()) $('repro').hidden = true; });
  RP.on('escoltada', (c) => BI.compta(c));
  RP.on('error', (c) => avis(T_('No es pot reproduir «{t}»', { t: c?.titol || '' })));

  // botons
  const clic = (ids, f) => ids.forEach((id) => { $(id).onclick = f; });
  clic(['b-play', 'ara-play', 'mini-play'], () => RP.alterna());
  clic(['b-seguent', 'ara-seguent', 'mini-seguent'], () => RP.seguent('pantalla'));
  clic(['b-anterior', 'ara-anterior', 'mini-anterior'], () => RP.anterior('pantalla'));
  clic(['b-aleatori', 'ara-aleatori'], () => { RP.alternaAleatori(); avis(R.aleatori ? T_('Aleatori activat') : T_('Aleatori desactivat'), { ms: 1500 }); });
  clic(['b-repeteix', 'ara-repeteix'], () => { RP.alternaRepeteix(); avis({ no: T_('No es repeteix'), tot: T_('Es repeteixen totes'), una: T_('Es repeteix aquesta cançó') }[R.repeteix], { ms: 1500 }); });
  clic(['repro-cor', 'ara-cor'], () => { const c = RP.actual(); if (c) { BI.alternaPreferida(c.k); pintaCor(); V.refrescaLlista(); } });
  V.posaAlCanviPreferida(pintaCor);
  $('repro-info').onclick = (e) => { if (!e.target.closest('button')) obreAra(); };
  $('ara-tanca').onclick = () => history.back();
  $('ara-mes').onclick = menuAra;
  $('ara-artista').onclick = () => {
    const c = RP.actual();
    const ar = c?.artista && B.perArtista.get(c.artista.toLowerCase());
    if (ar) { history.back(); V.ves('artista', { k: ar.k }); }
  };
  $('ara-b-cua').onclick = () => mostraPanell('cua');
  $('ara-b-lletra').onclick = () => mostraPanell('lletra');
  $('ara-b-eq').onclick = dialegEQ;
  $('b-eq').onclick = dialegEQ;
  $('ara-b-son').onclick = dialegSon;
  $('ara-b-vel').onclick = dialegVelocitat;
  $('b-cua').onclick = () => (!$('ara').hidden && panellActiu === 'cua' ? history.back() : obreAra('cua'));
  $('b-lletra').onclick = () => (!$('ara').hidden && panellActiu === 'lletra' ? history.back() : obreAra('lletra'));
  document.querySelectorAll('.pestanyes button').forEach((b) => { b.onclick = () => mostraPanell(b.dataset.p, true); });
  $('b-mut').onclick = () => RP.alternaMut();
  $('volum').oninput = (e) => { RP.posaVolum(e.target.value / 100); };
  // a Windows la roda del ratolí sobre el volum
  $('volum').addEventListener('wheel', (e) => { e.preventDefault(); RP.posaVolum(RP.R.volum + (e.deltaY < 0 ? 0.05 : -0.05)); }, { passive: false });
  for (const id of ['t-barra', 'ara-barra', 'mini-barra']) {
    const b = $(id);
    b.addEventListener('input', () => {
      arrossegantTemps = true;
      const d = RP.totalTemps();
      posaV(b, b.value / 1000);
      $('t-ara').textContent = $('ara-t').textContent = temps((b.value / 1000) * d);
    });
    b.addEventListener('change', () => { arrossegantTemps = false; RP.salt((b.value / 1000) * RP.totalTemps()); });
  }
  if (PL.ESC) {
    $('b-mini').hidden = false;
    $('b-mini').onclick = () => modeMini(true);
    $('mini-gran').onclick = () => modeMini(false);
  }

  // navegació
  document.querySelectorAll('#nav button').forEach((b) => { b.onclick = () => V.ves(b.dataset.vista, {}, true); });
  $('b-enrere').onclick = () => V.enrere();
  lliscar($('app'), (d) => { if (!hiHaObert()) V.passaPagina(d); });
  addEventListener('resize', acabaGir);
  $('b-opcions').onclick = dialegOpcions;
  $('b-opcions-m').onclick = dialegOpcions;
  const obreCerca = () => { $('barra-cerca').classList.add('oberta'); $('cerca').focus(); };
  $('b-cerca-m').onclick = obreCerca;
  let tc = 0;
  $('cerca').oninput = (e) => { clearTimeout(tc); tc = setTimeout(() => V.posaCerca(e.target.value), 140); };
  $('cerca').onkeydown = (e) => { if (e.key === 'Escape') { $('cerca').value = ''; V.posaCerca(''); $('barra-cerca').classList.remove('oberta'); $('cerca').blur(); } };
  $('b-cerca-neteja').onclick = () => { $('cerca').value = ''; V.posaCerca(''); $('cerca').focus(); };
  $('cerca').onblur = () => { if (!$('cerca').value) $('barra-cerca').classList.remove('oberta'); };
  V.posaAlRenderitzar(() => { if (!$('cerca').value) $('barra-cerca').classList.toggle('oberta', false); });

  // fitxers (web)
  $('fitxers').onchange = (e) => { afegeixWeb([...e.target.files]); e.target.value = ''; };
  $('carpeta-web').onchange = (e) => { afegeixWeb([...e.target.files]); e.target.value = ''; };

  // arrossegar fitxers a la finestra
  let dins = 0;
  addEventListener('dragenter', (e) => { if (e.dataTransfer?.types?.includes('Files')) { dins++; $('deixa').hidden = false; } });
  addEventListener('dragleave', () => { if (--dins <= 0) { dins = 0; $('deixa').hidden = true; } });
  addEventListener('dragover', (e) => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
  addEventListener('drop', (e) => {
    e.preventDefault();
    dins = 0; $('deixa').hidden = true;
    const fs = [...(e.dataTransfer?.files || [])];
    if (!fs.length) return;
    const camins = PL.ESC ? fs.map((f) => PL.ESC.camiDe(f)).filter(Boolean) : [];
    if (camins.length) obreExterns(camins); else afegeixWeb(fs);
  });

  // enrere (Android, botó del ratolí, Esc)
  addEventListener('popstate', () => { if (!tancaAra()) V.enrere(); });
  if (PL.appCap) {
    PL.appCap.addListener('backButton', () => {
      if (tancaDalt()) return;
      if (!$('ara').hidden) { history.back(); return; }
      if ($('barra-cerca').classList.contains('oberta') || $('cerca').value) { $('cerca').value = ''; V.posaCerca(''); $('barra-cerca').classList.remove('oberta'); return; }
      if (V.enrere()) return;
      PL.appCap.minimizeApp();      // la música continua sonant
    });
  }

  // teclat
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (hiHaObert()) return; if (!$('ara').hidden) { history.back(); return; } if (document.body.classList.contains('mode-mini')) modeMini(false); return; }
    const camp = e.target.closest?.('input[type=text], input[type=search], textarea, select');
    if (camp || hiHaObert()) return;
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && k.toLowerCase() === 'f') { e.preventDefault(); tancaMenus(); obreCerca(); return; }
    if (e.target.closest?.('input[type=range]') && /^Arrow/.test(k)) return;
    if (k === ' ' || k === 'MediaPlayPause') { e.preventDefault(); RP.alterna(); }
    else if (k === 'ArrowRight' && ctrl) RP.seguent('teclat');
    else if (k === 'ArrowLeft' && ctrl) RP.anterior('teclat');
    else if (k === 'ArrowRight') RP.salt(RP.posicio() + 5);
    else if (k === 'ArrowLeft') RP.salt(RP.posicio() - 5);
    else if (k === 'ArrowUp') { e.preventDefault(); RP.posaVolum(R.volum + 0.05); }
    else if (k === 'ArrowDown') { e.preventDefault(); RP.posaVolum(R.volum - 0.05); }
    else if (k.toLowerCase() === 'm' && !ctrl) RP.alternaMut();
    else if (k.toLowerCase() === 's' && !ctrl) $('b-aleatori').click();
    else if (k.toLowerCase() === 'r' && !ctrl) $('b-repeteix').click();
    else if (k.toLowerCase() === 'l' && !ctrl) $('repro-cor').click();
  });
  addEventListener('mouseup', (e) => { if (e.button === 3) V.enrere(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { pintaTemps(); visualitza(); segueixColor(); } });

  PL.onObre((llista, album, silenci) => {
    if (silenci) { discPendent = album; continuaPendent = album < 0; amagada = true; if (B.cancons.length) iniciaSilenci(); return; }
    if (album >= 0) { recuperat = true; discPendent = album; if (B.cancons.length) posaDisc(album, true); else setTimeout(() => { if (discPendent === album && !carregant) obreExterns(llista); }, 9000); } else obreExterns(llista); });
  // un disc sencer demanat des de fora (col·lecció de CD del launcher Full)
  PL.onAccioNatiu((a, v) => {
    if (a === 'album') posaDisc(v, false);
  });
}

// ---------------- discos sencers i «segueix amb el disc següent» ----------------
let discPendent = -1, continuaPendent = false, amagada = false;
/** L'app és oberta però no es veu (launcher Full): posa el disc o continua on era; si no pot, es mostra. */
function iniciaSilenci() {
  if (!amagada) return;
  amagada = false;
  if (discPendent >= 0) { recuperat = true; if (!cancosDisc(discPendent).length) PL.mostraApp(); posaDisc(discPendent, false); return; }
  if (!continuaPendent) return;
  continuaPendent = false;
  recuperaSiCal();
  if (!RP.actual() && B.cancons.length) RP.reprodueix(B.cancons.map((c) => c.k), 0);
  else if (RP.actual()) RP.play();
  else PL.mostraApp();
}
const cancosDisc = (id) => BI.totesLesCancons().filter((c) => c.albumId === id && !c.uri)
  .sort((x, y) => (x.disc || 0) - (y.disc || 0) || (x.pista || 0) - (y.pista || 0) || String(x.titol).localeCompare(String(y.titol)));
/** Posa un disc. Si l'app s'ha obert només per això (launcher Full), torna enrere quan ja sona. */
function posaDisc(id, torna) {
  discPendent = -1;
  const l = cancosDisc(id);
  if (!l.length) return;
  RP.reprodueix(l.map((c) => c.k), 0, { de: l[0].album || '' });
  if (torna && PL.appCap) setTimeout(() => { if (RP.sona()) PL.appCap.minimizeApp(); }, 1500);
}
/** Quan comença l'última cançó de la cua, hi afegeix el disc següent (per artista i àlbum) perquè la música no s'aturi. */
function segueixDisc(c) {
  if (!PL.NATIU || !c || c.uri || !(c.albumId >= 0) || op().segueix === false || RP.R.repeteix !== 'no' || RP.R.pos < RP.R.cua.length - 1) return;
  const vist = new Map();
  for (const x of BI.totesLesCancons()) if (!x.uri && x.albumId >= 0 && !vist.has(x.albumId)) vist.set(x.albumId, x);
  const discos = [...vist.values()].sort((a, b) => String(a.artista || '').localeCompare(String(b.artista || '')) || String(a.album || '').localeCompare(String(b.album || '')) || a.albumId - b.albumId);
  if (discos.length < 2) return;
  const i = discos.findIndex((x) => x.albumId === c.albumId);
  const l = cancosDisc(discos[(i + 1) % discos.length].albumId);
  if (l.length) RP.afegeixCua(l.map((x) => x.k));
}

// ---------------- arrencada ----------------
async function inicia() {
  posaIdioma(op().idioma);
  I18N.tradueix(document.body);
  PL.textosNatiu();
  PL.barresNatives();
  segueixColor();
  addEventListener('xoriguer-tema', () => { acabaGir(); PL.barresNatives(); });
  RP.R.cerca = BI.cerca;
  for (const c of llegeix('extres', [])) if (c && c.k) B.extres.set(c.k, c);
  connecta();
  pintaMode(); pintaVolum(); pintaEstat();
  // escriptori: la biblioteca d'abans, de seguida
  if (PL.tipus === 'escriptori') {
    const cau = llegeix('bib', null);
    if (cau && cau.length) { BI.posa(cau); V.renderitza(); recuperaSiCal(); }
  }
  if (PL.tipus === 'web') V.renderitza();
  await carregaBiblioteca(false);
  if (amagada) iniciaSilenci();
  else if (discPendent >= 0) posaDisc(discPendent, true);
  recuperaSiCal();
  if (!RP.actual() && B.extres.size && !recuperat) { recuperat = true; RP.recupera(); }
  else if (!B.cancons.length && B.extres.size) RP.recupera();
  PL.ESC?.llest();
  window.XActualitza?.inicia({ app: 'musica', versio: VERSIO });
  setTimeout(() => buscaActualitzacio(false), 4000);
  // escriptori: en tornar a la finestra, si fa més d'una hora que no ha mirat, torna a mirar
  if (PL.ESC) document.addEventListener('visibilitychange', () => { if (!document.hidden) buscaActualitzacio(false); });
  if (!PL.NATIU && !PL.ESC && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
inicia();
