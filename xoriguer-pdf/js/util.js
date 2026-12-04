// Utilitats comunes: DOM, traducció, avisos, diàlegs, progrés i desament de preferències.
export const $ = (id) => document.getElementById(id);
export const T_ = (s, v) => (window.I18N ? window.I18N.t(s, v) : s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const PREFIX = 'xp.';
export function llegeix(k, def) {
  try { const v = localStorage.getItem(PREFIX + k); return v == null ? def : JSON.parse(v); } catch { return def; }
}
export function desa(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch { /* ple */ } }

export function mida(b) {
  if (b == null) return '';
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0; let x = b;
  while (x >= 1024 && i < u.length - 1) { x /= 1024; i++; }
  return (i ? x.toFixed(x < 10 ? 1 : 0) : x) + ' ' + u[i];
}
export function dataCurta(t) {
  try { return new Date(t).toLocaleString(window.I18N?.llengua || 'ca', { dateStyle: 'short', timeStyle: 'short' }); } catch { return ''; }
}

let tAvis = 0;
export function avis(text, ms = 3200) {
  const a = $('avis');
  a.textContent = text; a.hidden = false;
  clearTimeout(tAvis); tAvis = setTimeout(() => { a.hidden = true; }, ms);
}

// ---------- progrés ----------
export const progres = {
  obre(titol, text = '') {
    $('pr-titol').textContent = titol; $('pr-text').textContent = text;
    $('pr-barra').classList.add('indef'); $('pr-barra').firstElementChild.style.width = '';
    const d = $('dlg-progres'); if (!d.open) d.showModal();
  },
  posa(frac, text) {
    const b = $('pr-barra'); b.classList.remove('indef'); b.firstElementChild.style.width = Math.round(frac * 100) + '%';
    if (text != null) $('pr-text').textContent = text;
  },
  tanca() { const d = $('dlg-progres'); if (d.open) d.close(); },
};
$('dlg-progres')?.addEventListener('cancel', (e) => e.preventDefault());

// ---------- diàleg genèric ----------
/** dialeg({titol, html, accions:[{text, valor, primari, perill}], enObrir(cos)}) → Promise(valor o null). */
export function dialeg({ titol, html = '', accions = [{ text: T_("D'acord"), valor: 'ok', primari: true }], enObrir, valida, ample = false }) {
  const d = $('dlg');
  d.classList.toggle('ample', ample);
  $('dlg-titol').textContent = titol;
  const cos = $('dlg-cos'); cos.innerHTML = html;
  const acc = $('dlg-accions'); acc.innerHTML = '';
  return new Promise((resol) => {
    let fet = false;
    const acaba = (v) => { if (fet) return; fet = true; d.removeEventListener('close', enTancar); if (d.open) d.close(); resol(v); };
    const enTancar = () => acaba(null);
    for (const a of accions) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = a.text;
      if (a.primari) b.className = 'primari';
      if (a.perill) b.className = 'perill';
      b.onclick = async () => {
        if (a.valor !== null && a.valor !== 'cancel' && valida) { const ok = await valida(a.valor, cos); if (!ok) return; }
        acaba(a.valor);
      };
      acc.appendChild(b);
    }
    d.addEventListener('close', enTancar);
    window.I18N?.tradueix(cos);
    d.showModal();
    enObrir?.(cos);
    const primer = cos.querySelector('input:not([type=checkbox]):not([type=radio]), textarea, select');
    if (primer) setTimeout(() => primer.focus(), 30);
  });
}
export const confirma = (titol, text, si = T_('Sí'), perill = false) =>
  dialeg({ titol, html: `<p>${text}</p>`, accions: [{ text: T_('Cancel·la'), valor: null }, { text: si, valor: 'ok', primari: !perill, perill }] }).then((v) => v === 'ok');

/** Llegeix un File/Blob com a Uint8Array */
export async function bytesDe(f) { return new Uint8Array(await f.arrayBuffer()); }

/** Interpreta rangs de pàgines «1-3, 5, 8-» (base 1) → índexs base 0 ordenats i únics. */
export function rangs(text, total) {
  const out = new Set();
  for (const tros of String(text).split(/[,;\s]+/).filter(Boolean)) {
    const m = /^(\d*)\s*-\s*(\d*)$/.exec(tros);
    if (m) {
      const a = m[1] ? +m[1] : 1; const b = m[2] ? +m[2] : total;
      for (let i = Math.max(1, a); i <= Math.min(total, b); i++) out.add(i - 1);
    } else if (/^\d+$/.test(tros)) { const n = +tros; if (n >= 1 && n <= total) out.add(n - 1); } else return null;
  }
  return [...out].sort((x, y) => x - y);
}

/** Color '#rrggbb' → [r, g, b] entre 0 i 1 */
export function rgb(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

export function nomSenseExt(n) { return String(n || 'document').replace(/\.pdf$/i, ''); }
