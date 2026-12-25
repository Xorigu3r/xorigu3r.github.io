// Xoriguer Música — utilitats: DOM, textos, desar, diàlegs, menús i avisos.
export const $ = (id) => document.getElementById(id);
export const T_ = (s, v) => (window.I18N ? window.I18N.t(s, v) : s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ic = (n, cls = '') => `<svg class="ic ${cls}"><use href="#i-${n}"/></svg>`;

export function llegeix(k, d) {
  try { const v = localStorage.getItem('xm.' + k); return v === null ? d : JSON.parse(v); } catch { return d; }
}
export function desa(k, v) {
  try { localStorage.setItem('xm.' + k, JSON.stringify(v)); return true; } catch { return false; }
}

/** 3:07 · 1:02:33 */
export function temps(s) {
  if (!isFinite(s) || s < 0) s = 0;
  s = Math.floor(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`;
}
/** 2 h 15 min · 42 min */
export function durada(s) {
  const m = Math.round((s || 0) / 60);
  if (m < 60) return T_('{n} min', { n: m });
  return T_('{h} h {m} min', { h: Math.floor(m / 60), m: m % 60 });
}
export const plural = (n, u, p) => `${n.toLocaleString(locale())} ${n === 1 ? T_(u) : T_(p)}`;
export const locale = () => ({ ca: 'ca', es: 'es', fr: 'fr', en: 'en' }[window.I18N?.llengua || 'ca'] || 'ca');
export const mida = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB').replace('.', locale() === 'en' ? '.' : ',');

/** Text sense accents i en minúscules (per cercar i ordenar). */
export const pla = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const col = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true, ignorePunctuation: true });
export const compara = (a, b) => {
  // els buits al final
  if (!a && b) return 1;
  if (a && !b) return -1;
  return col.compare(a || '', b || '');
};
/** Treu «The », «El », «La »... per ordenar els artistes com fan els reproductors. */
export const clauOrdre = (s) => String(s || '').replace(/^(the|el|la|els|les|los|las|le|l')\s+/i, '');

export function hashColor(s) {
  let h = 0;
  for (const c of String(s || '')) h = (h * 31 + c.charCodeAt(0)) | 0;
  const tons = [[49, 64, 90, 39, 53, 74], [74, 58, 46, 49, 40, 34], [44, 74, 84, 30, 48, 62], [70, 52, 80, 44, 36, 62], [52, 78, 70, 34, 54, 52], [84, 60, 44, 58, 42, 34]];
  const t = tons[Math.abs(h) % tons.length];
  return `--c1: rgb(${t[0]},${t[1]},${t[2]}); --c2: rgb(${t[3]},${t[4]},${t[5]})`;
}

// ---------------- avisos ----------------
export function avis(text, o = {}) {
  const d = document.createElement('div');
  d.className = 'avis';
  d.innerHTML = `<span>${esc(text)}</span>`;
  if (o.accio) {
    const b = document.createElement('button');
    b.textContent = o.accio;
    b.onclick = () => { d.remove(); o.fes?.(); };
    d.appendChild(b);
  }
  $('avisos').appendChild(d);
  setTimeout(() => d.remove(), o.ms || 3200);
}

// ---------------- diàlegs ----------------
const pilaTanca = [];
/** Tanca el diàleg o menú de dalt de tot (botó enrere d'Android / Esc). true si n'hi havia. */
export function tancaDalt() {
  const f = pilaTanca.pop();
  if (!f) return false;
  f();
  return true;
}
export const hiHaObert = () => pilaTanca.length > 0;

/**
 * dialeg({titol, html, accions:[{text, valor, primari, perill}], ample, full, alObrir(cos, tanca)}) -> Promise(valor)
 * Esc, el fons o la creu tornen null.
 */
export function dialeg(o) {
  return new Promise((ok) => {
    const f = document.createElement('div');
    f.className = 'fons-dialeg' + (o.full ? ' full' : '');
    f.innerHTML = `<div class="dialeg ${o.ample ? 'ample' : ''}" role="dialog" aria-modal="true">
      <div class="dialeg-cap"><h2>${esc(o.titol || '')}</h2><button class="ic-boto" data-x title="${esc(T_('Tanca'))}">${ic('tanca')}</button></div>
      <div class="dialeg-cos">${o.html || ''}</div>
      ${o.accions && o.accions.length ? '<div class="dialeg-peu"></div>' : ''}</div>`;
    let fet = false;
    const tanca = (v) => {
      if (fet) return;
      fet = true;
      const i = pilaTanca.indexOf(tancaEsc);
      if (i >= 0) pilaTanca.splice(i, 1);
      f.remove();
      document.removeEventListener('keydown', tecla, true);
      ok(v === undefined ? null : v);
    };
    const tancaEsc = () => tanca(null);
    const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); tanca(null); } };
    for (const a of o.accions || []) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = a.text;
      if (a.primari) b.className = 'primari';
      if (a.perill) b.className = 'perill';
      b.onclick = () => tanca(a.valor);
      f.querySelector('.dialeg-peu').appendChild(b);
    }
    f.querySelector('[data-x]').onclick = () => tanca(null);
    f.addEventListener('pointerdown', (e) => { if (e.target === f) f.dataset.fora = '1'; });
    f.addEventListener('click', (e) => { if (e.target === f && f.dataset.fora) tanca(null); delete f.dataset.fora; });
    document.addEventListener('keydown', tecla, true);
    pilaTanca.push(tancaEsc);
    document.body.appendChild(f);
    o.alObrir?.(f.querySelector('.dialeg-cos'), tanca);
    const inp = f.querySelector('input[type=text]');
    if (inp) setTimeout(() => { inp.focus(); inp.select(); }, 30);
  });
}

export async function pregunta(titol, text, si, perill) {
  return (await dialeg({ titol, html: `<p>${esc(text)}</p>`, accions: [{ text: T_('Cancel·la'), valor: false }, { text: si, valor: true, primari: !perill, perill }] })) === true;
}
export async function demanaText(titol, valor = '', boto = T_("D'acord")) {
  let inp;
  const v = await dialeg({
    titol, html: `<input type="text" maxlength="120" value="${esc(valor)}">`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: boto, valor: 'ok', primari: true }],
    alObrir: (cos, tanca) => { inp = cos.querySelector('input'); inp.onkeydown = (e) => { if (e.key === 'Enter') tanca('ok'); }; },
  });
  return v === 'ok' ? inp.value.trim() : null;
}

// ---------------- menús ----------------
/**
 * menu(event|element, [{ic, text, fes} | '-'], {cap: html}) — al mòbil surt de baix; a l'ordinador, al costat del clic.
 */
export function menu(on, items, o = {}) {
  tancaMenus();
  const mob = window.matchMedia('(max-width: 600px)').matches;
  const fons = document.createElement('div');
  fons.className = 'fons-menu' + (mob ? ' full' : '');
  const m = document.createElement('div');
  m.className = 'menu' + (mob ? ' full' : '');
  m.setAttribute('role', 'menu');
  if (o.cap) m.innerHTML = `<div class="menu-cap">${o.cap}</div>`;
  for (const it of items) {
    if (!it) continue;
    if (it === '-') { m.appendChild(document.createElement('hr')); continue; }
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `${ic(it.ic || 'nota')}<span>${esc(it.text)}</span>`;
    b.onclick = () => { tanca(); it.fes(); };
    m.appendChild(b);
  }
  const tanca = () => {
    if (menuObert === tanca) menuObert = null;
    fons.remove(); m.remove();
    const i = pilaTanca.indexOf(tanca);
    if (i >= 0) pilaTanca.splice(i, 1);
  };
  fons.onclick = tanca;
  fons.oncontextmenu = (e) => { e.preventDefault(); tanca(); };
  pilaTanca.push(tanca);
  menuObert = tanca;
  document.body.append(fons, m);
  if (!mob) {
    let x, y;
    if (on && on.clientX !== undefined && (on.clientX || on.clientY)) { x = on.clientX; y = on.clientY; }
    else {
      const el = on?.currentTarget || on?.target || on;
      const r = el?.getBoundingClientRect ? el.getBoundingClientRect() : { left: innerWidth / 2, bottom: innerHeight / 2, right: innerWidth / 2 };
      x = r.right; y = r.bottom;
    }
    const w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(x - (x + w > innerWidth - 8 ? w : 0), innerWidth - w - 8)) + 'px';
    m.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + 'px';
  }
  return tanca;
}
let menuObert = null;
export function tancaMenus() { if (menuObert) menuObert(); }
