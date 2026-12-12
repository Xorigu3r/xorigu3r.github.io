// Utilitats comunes: DOM, traduccions, avisos i diàlegs (estil Xoriguer).
export const $ = (id) => document.getElementById(id);
export const T_ = (s, v) => (window.I18N ? window.I18N.t(s, v) : s.replace(/\{(\w+)\}/g, (m, k) => (v && k in v ? v[k] : m)));
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function llegeix(k, d) { try { const v = localStorage.getItem('xe.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }
export function desa(k, v) { try { localStorage.setItem('xe.' + k, JSON.stringify(v)); } catch { /* res */ } }

let tAvis = 0;
export function avis(text, ms = 2600) {
  const a = $('avis');
  if (!a) return;
  a.textContent = text; a.hidden = false;
  a.classList.remove('surt'); void a.offsetWidth; a.classList.add('surt');
  clearTimeout(tAvis); tAvis = setTimeout(() => { a.hidden = true; }, ms);
}

/**
 * Diàleg modal. o: {titol, html, accions:[{text, valor, primari, perill}], ample, enviar}
 * Retorna el valor del botó (o null si es tanca). Si un camp té data-valor, el diàleg retorna {valor, camps}.
 */
export function dialeg(o) {
  return new Promise((resol) => {
    const d = document.createElement('dialog');
    d.className = 'dlg' + (o.ample ? ' ample' : '');
    d.innerHTML = `<form method="dialog"><h2></h2><div class="cos"></div><div class="accions"></div></form>`;
    d.querySelector('h2').textContent = o.titol || '';
    if (!o.titol) d.querySelector('h2').remove();
    d.querySelector('.cos').innerHTML = o.html || '';
    const acc = d.querySelector('.accions');
    let valor = null;
    for (const a of o.accions || [{ text: T_("D'acord"), valor: 'ok', primari: true }]) {
      const b = document.createElement('button');
      b.type = a.primari ? 'submit' : 'button';
      b.textContent = a.text;
      if (a.primari) b.className = 'primari';
      if (a.perill) b.className = 'perill';
      b.onclick = (e) => { if (!a.primari) e.preventDefault(); valor = a.valor; if (!a.primari) d.close(); };
      acc.appendChild(b);
    }
    d.querySelectorAll('.cos [data-valor]').forEach((b) => (b.onclick = (e) => { e.preventDefault(); valor = b.dataset.valor; d.close(); }));
    d.addEventListener('submit', () => { if (valor === null) valor = (o.accions || []).find((a) => a.primari)?.valor ?? 'ok'; });
    d.addEventListener('close', () => {
      const camps = {};
      d.querySelectorAll('[name]').forEach((x) => { camps[x.name] = x.type === 'checkbox' ? x.checked : x.value; });
      const recollit = o.recull ? o.recull(d) : undefined;
      d.remove();
      resol(o.recull ? { valor, recollit } : o.ambCamps ? { valor, camps } : valor);
    });
    d.addEventListener('cancel', () => { valor = null; });
    document.body.appendChild(d);
    if (window.I18N && o.tradueix) window.I18N.tradueix(d);
    d.showModal();
    const f = d.querySelector('input:not([type=checkbox]),select,textarea');
    if (f) { f.focus(); if (f.select) f.select(); }
    if (o.obert) o.obert(d);
  });
}

export async function demana(titol, valor = '', etiqueta = '') {
  const r = await dialeg({
    titol, ambCamps: true,
    html: `${etiqueta ? `<label class="camp"><span>${esc(etiqueta)}</span>` : '<label class="camp">'}<input name="v" value="${esc(valor)}" autocomplete="off" spellcheck="false"></label>`,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: T_("D'acord"), valor: 'ok', primari: true }],
  });
  return r.valor === 'ok' ? r.camps.v : null;
}

export async function confirma(titol, text, si = T_("D'acord"), perill = false) {
  const v = await dialeg({ titol, html: text ? `<p>${text}</p>` : '', accions: [{ text: T_('Cancel·la'), valor: null }, { text: si, valor: 'ok', primari: !perill, perill }] });
  return v === 'ok';
}
