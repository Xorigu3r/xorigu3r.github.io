// Utilitats comunes: DOM, traducció, avisos, diàlegs, progrés, formats i preferències petites (localStorage).
export const $ = (id) => document.getElementById(id);
export const T_ = (s, v) => (window.I18N ? window.I18N.t(s, v) : s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const PREFIX = 'xfc.';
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
if (typeof document !== 'undefined') $('dlg-progres')?.addEventListener('cancel', (e) => e.preventDefault());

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
    const primer = cos.querySelector('input:not([type=checkbox]):not([type=radio]):not([readonly]), textarea, select');
    const boto = acc.querySelector('button.primari');
    if (primer) setTimeout(() => primer.focus(), 30); else if (boto) setTimeout(() => boto.focus(), 30);
  });
}
export const confirma = (titol, text, si = T_('Sí'), perill = false) =>
  dialeg({ titol, html: `<p>${text}</p>`, accions: [{ text: T_('Cancel·la'), valor: null }, { text: si, valor: 'ok', primari: !perill, perill }] }).then((v) => v === 'ok');

/** Llegeix un File/Blob com a Uint8Array */
export async function bytesDe(f) { return new Uint8Array(await f.arrayBuffer()); }

/** Import en euros amb format local (1.234,56 €). */
export function euros(x) {
  if (x == null || isNaN(x)) return '';
  try { return new Intl.NumberFormat(window.I18N?.llengua || 'ca', { style: 'currency', currency: 'EUR' }).format(x); } catch { return x.toFixed(2) + ' €'; }
}
/** Data (Date o ISO) en format curt sense hora. */
export function dataDia(t) {
  try { return new Date(t).toLocaleDateString(window.I18N?.llengua || 'ca', { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch { return ''; }
}
/** 'aaaa-mm-dd' local d'una Date. */
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Date local (00:00) d'un 'aaaa-mm-dd'. */
export const deIso = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
/** Executa fn sobre cada element amb un màxim de n alhora. */
export async function enParalel(llista, n, fn) {
  const res = new Array(llista.length); let i = 0;
  const treballa = async () => { while (i < llista.length) { const k = i++; res[k] = await fn(llista[k], k); } };
  await Promise.all(Array.from({ length: Math.min(n, llista.length) }, treballa));
  return res;
}
/** SHA-256 en hexadecimal (per reconèixer factures repetides o ja enviades). */
export async function sha256(u8) {
  const h = await crypto.subtle.digest('SHA-256', u8);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
export function b64De(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
export function deB64(b64) {
  const bin = atob(b64); const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}
/** Treu caràcters que no poden anar en un nom de fitxer. */
export const nomNet = (s, max = 60) => String(s || '').normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();
