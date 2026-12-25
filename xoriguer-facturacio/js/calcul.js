// Càlculs d'imports. Tot en cèntims (enters) per no tenir errors d'arrodoniment.
// La base de cada línia s'arrodoneix al cèntim; l'IVA es calcula per tipus sobre la suma de bases (com demana Hisenda).
export const cents = (x) => Math.round((+x || 0) * 100);
export const eur = (c) => c / 100;

/** Llegeix un número escrit per una persona: «1.234,5», «1234.5», «12,50 €»… */
export function numero(s) {
  if (typeof s === 'number') return isFinite(s) ? s : 0;
  let t = String(s ?? '').replace(/[^\d,.\-]/g, '');
  if (!t) return 0;
  const coma = t.lastIndexOf(','), punt = t.lastIndexOf('.');
  if (coma > -1 && punt > -1) {
    if (coma > punt) t = t.replace(/\./g, '').replace(',', '.'); else t = t.replace(/,/g, '');
  } else if (coma > -1) t = t.replace(/\./g, '').replace(',', '.');
  else if ((t.match(/\./g) || []).length > 1) t = t.replace(/\./g, '');
  const n = parseFloat(t);
  return isFinite(n) ? n : 0;
}

/** Base d'una línia en cèntims: quantitat × preu − descompte. */
export function baseLinia(l) {
  const q = +l.q || 0, preu = +l.preu || 0, dte = Math.min(100, Math.max(0, +l.dte || 0));
  return Math.round(q * preu * (1 - dte / 100) * 100);
}

/** Totals d'un document → {base, ivas:[{tipus, base, quota}], iva, irpf, irpfPerc, total, unitats} (en cèntims). */
export function totals(doc) {
  const grups = new Map();
  let base = 0, unitats = 0;
  for (const l of doc.linies || []) {
    const b = baseLinia(l);
    base += b; unitats += +l.q || 0;
    const t = +l.iva || 0;
    grups.set(t, (grups.get(t) || 0) + b);
  }
  const ivas = [...grups.entries()].sort((a, b) => b[0] - a[0]).map(([tipus, b]) => ({ tipus, base: b, quota: Math.round(b * tipus / 100) }));
  const iva = ivas.reduce((s, g) => s + g.quota, 0);
  const irpfPerc = +doc.irpf || 0;
  const irpf = Math.round(base * irpfPerc / 100);
  return { base, ivas, iva, irpf, irpfPerc, total: base + iva - irpf, unitats };
}

/** Text d'un percentatge sense decimals inútils: 21 → «21», 10.5 → «10,5». */
export const perc = (x, l = 'ca') => (+x || 0).toLocaleString(l, { maximumFractionDigits: 2 });
