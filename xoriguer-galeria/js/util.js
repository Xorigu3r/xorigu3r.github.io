// Xoriguer Galeria — utilitats: textos, dates, mides, desar opcions i diàlegs/menús/avisos.
export const $ = (id) => document.getElementById(id);
export const T_ = (s, v) => (window.I18N ? window.I18N.t(s, v) : s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ic = (n, cls = '') => `<svg class="ic ${cls}"><use href="#i-${n}"/></svg>`;
export const plural = (n, u, p) => `${n.toLocaleString(locale())} ${T_(n === 1 ? u : p)}`;

// ---------------- desar (localStorage, prefix xg.) ----------------
export function llegeix(k, d) {
  try { const v = localStorage.getItem('xg.' + k); return v === null ? d : JSON.parse(v); } catch { return d; }
}
export function desa(k, v) {
  try { localStorage.setItem('xg.' + k, JSON.stringify(v)); } catch { /* ple o bloquejat */ }
}

// ---------------- formats ----------------
export function locale() {
  const l = window.I18N ? window.I18N.llengua : 'ca';
  return { ca: 'ca-ES', es: 'es-ES', fr: 'fr-FR', en: 'en-GB' }[l] || 'ca-ES';
}
const fmtCache = new Map();
function fmt(opts) {
  const k = locale() + JSON.stringify(opts);
  if (!fmtCache.has(k)) fmtCache.set(k, new Intl.DateTimeFormat(locale(), opts));
  return fmtCache.get(k);
}
export const majuscula = (s) => (s ? s[0].toLocaleUpperCase() + s.slice(1) : s);

export function inicDia(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
export function inicMes(t) { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); }

/** «Avui», «Ahir», «dimarts, 3 de novembre» o «3 de novembre de 2023». */
export function textDia(t) {
  const avui = inicDia(Date.now());
  const d = inicDia(t);
  if (d === avui) return T_('Avui');
  const ahir = new Date(avui); ahir.setDate(ahir.getDate() - 1);
  if (d === ahir.getTime()) return T_('Ahir');
  const any = new Date(t).getFullYear() === new Date().getFullYear();
  return majuscula(fmt(any ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }).format(t));
}
export function textMes(t, ambAny = true) {
  const any = new Date(t).getFullYear() === new Date().getFullYear();
  return majuscula(fmt(ambAny && !any ? { month: 'long', year: 'numeric' } : { month: 'long' }).format(t));
}
export const textMesAny = (t) => majuscula(fmt({ month: 'long', year: 'numeric' }).format(t));
export const textDiaSetmana = (t) => fmt({ weekday: 'long' }).format(t);
export const textMesCurt = (t) => fmt({ month: 'short' }).format(t).replace(/^d[e’'] ?|\.$/g, '');
export const textData = (t) => majuscula(fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(t));
export const textHora = (t) => fmt({ hour: '2-digit', minute: '2-digit' }).format(t);
export const textDataCurta = (t) => fmt({ day: 'numeric', month: 'short', year: 'numeric' }).format(t);
export const nomMes = (m) => fmt({ month: 'long' }).format(new Date(2020, m, 15));

export function mida(b) {
  if (!b) return '0 B';
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; }
  return (i === 0 ? b : b.toFixed(b < 10 ? 1 : 0)).toLocaleString(locale()) + ' ' + u[i];
}
export function durada(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0');
}
export const normalitza = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// ---------------- avisos ----------------
export function avis(text, accio, ms = 3200) {
  const a = document.createElement('div');
  a.className = 'avis';
  a.innerHTML = `<span>${esc(text)}</span>`;
  if (accio) {
    const b = document.createElement('button');
    b.textContent = accio.text;
    b.onclick = () => { a.remove(); accio.fes(); };
    a.appendChild(b);
  }
  $('avisos').appendChild(a);
  setTimeout(() => a.remove(), accio ? Math.max(ms, 5000) : ms);
}

// ---------------- pila per al botó enrere ----------------
const pila = [];
/** Registra una capa que es tanca amb el botó enrere. Retorna la funció per treure-la. */
export function capa(tanca) {
  const e = { tanca };
  pila.push(e);
  return () => { const i = pila.indexOf(e); if (i >= 0) pila.splice(i, 1); };
}
/** true si ha tancat alguna cosa. */
export function enrereCapa() {
  const e = pila.pop();
  if (!e) return false;
  e.tanca();
  return true;
}

// ---------------- diàlegs ----------------
/** dialeg({titol, html, botons:[{text, valor, primari, perill}], full, ample, enObrir}) -> Promise<valor|null> */
export function dialeg(o) {
  return new Promise((ok) => {
    const f = document.createElement('div');
    f.className = 'fons-dialeg' + (o.full ? ' full' : '');
    f.innerHTML = `<div class="dialeg${o.ample ? ' ample' : ''}" role="dialog" aria-modal="true">
      ${o.titol != null ? `<div class="dialeg-cap"><h2>${esc(o.titol)}</h2><button class="ic-boto" data-tanca title="${esc(T_('Tanca'))}">${ic('tanca')}</button></div>` : ''}
      <div class="dialeg-cos">${o.html || ''}</div>
      ${o.botons && o.botons.length ? '<div class="dialeg-peu"></div>' : ''}
    </div>`;
    let fet = false;
    const treu = capa(() => tanca(null));
    function tanca(v) {
      if (fet) return;
      fet = true;
      treu();
      f.remove();
      ok(v);
    }
    f.addEventListener('click', (e) => { if (e.target === f || e.target.closest('[data-tanca]')) tanca(null); });
    for (const b of o.botons || []) {
      const e = document.createElement('button');
      e.textContent = b.text;
      if (b.primari) e.className = 'primari';
      if (b.perill) e.className = 'perill';
      e.onclick = () => tanca(b.valor !== undefined ? b.valor : b.text);
      f.querySelector('.dialeg-peu').appendChild(e);
    }
    document.body.appendChild(f);
    f.tanca = tanca;
    if (o.enObrir) o.enObrir(f.querySelector('.dialeg-cos'), tanca, f);
  });
}
export const confirma = (titol, text, ok, perill) => dialeg({ titol, html: `<p>${esc(text)}</p>`, full: true,
  botons: [{ text: T_('Cancel·la'), valor: false }, { text: ok, valor: true, primari: !perill, perill }] });

export function demanaText(titol, valor = '', ok = T_('D\'acord')) {
  let input;
  return dialeg({
    titol, full: true, html: `<input type="text" id="dt-text" value="${esc(valor)}" autocomplete="off" spellcheck="false">`,
    botons: [{ text: T_('Cancel·la'), valor: null }, { text: ok, valor: '__ok', primari: true }],
    enObrir: (cos, tanca) => {
      input = cos.querySelector('input');
      setTimeout(() => { input.focus(); const p = valor.lastIndexOf('.'); input.setSelectionRange(0, p > 0 ? p : valor.length); }, 60);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') tanca('__ok'); });
    },
  }).then((v) => (v === '__ok' ? input.value.trim() : null));
}

// ---------------- menús ----------------
/** menu(elementOEvent, [{text, ic, fes, perill} | '-'], {cap}) */
export function menu(on, items, opts = {}) {
  const fons = document.createElement('div');
  const m = document.createElement('div');
  const full = matchMedia('(max-width: 600px)').matches;
  fons.className = 'fons-menu' + (full ? ' full' : '');
  m.className = 'menu' + (full ? ' full' : '');
  if (opts.cap) m.innerHTML = `<div class="menu-cap"><b>${esc(opts.cap)}</b>${opts.sub ? `<small>${esc(opts.sub)}</small>` : ''}</div>`;
  let treu = null;
  const tanca = () => { fons.remove(); m.remove(); if (treu) treu(); };
  for (const it of items) {
    if (!it) continue;
    if (it === '-') { m.appendChild(document.createElement('hr')); continue; }
    const b = document.createElement('button');
    if (it.perill) b.className = 'perill';
    b.innerHTML = `${it.ic ? ic(it.ic) : ''}<span>${esc(it.text)}</span>`;
    b.onclick = () => { tanca(); it.fes(); };
    m.appendChild(b);
  }
  fons.onclick = tanca;
  document.body.append(fons, m);
  treu = capa(tanca);
  if (!full) {
    const r = on && on.getBoundingClientRect ? on.getBoundingClientRect() : { left: on?.clientX || 100, right: on?.clientX || 100, top: on?.clientY || 100, bottom: on?.clientY || 100 };
    const w = m.offsetWidth, h = m.offsetHeight;
    let x = Math.min(r.right - w, innerWidth - w - 8);
    if (x < 8) x = Math.min(r.left, innerWidth - w - 8);
    let y = r.bottom + 4;
    if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 4);
    m.style.left = Math.max(8, x) + 'px';
    m.style.top = y + 'px';
  }
  return tanca;
}
