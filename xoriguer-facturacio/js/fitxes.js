// Clients, productes i emissors: llistes amb cerca i formularis.
import { $, T_, esc, avis, dialeg, confirma, euros } from './util.js';
import { D, desa, nouClient, nouProducte, nouEmissor, ultimNum, posaProxim, formataNumero, SERIE_DEFECTE } from './dades.js';
import { totals, numero, eur, perc } from './calcul.js';
import { triaFitxers } from './plataforma.js';
import { PEU_RGPD } from './importa.js';
import { registra } from './nav.js';

/** Text sense accents ni majúscules, per cercar. */
export const pla = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const coincideix = (q, ...camps) => { const p = pla(q).split(/\s+/).filter(Boolean); const t = pla(camps.join(' ')); return p.every((x) => t.includes(x)); };
export const IVES = [21, 10, 4, 0];
const IDIOMES = () => [['', T_("El de l'emissor")], ['ca', 'Català'], ['es', 'Español'], ['fr', 'Français'], ['en', 'English']];
const val = (cos, id) => cos.querySelector('#' + id).value.trim();

// ================= CLIENTS =================
function estadistiquesClients() {
  const m = new Map();
  for (const d of D.documents) {
    if (d.tipus === 'pressupost' || d.estat === 'esborrany' || d.estat === 'anullada' || !d.clientId) continue;
    const x = m.get(d.clientId) || { total: 0, pendent: 0, n: 0 };
    const t = totals(d).total; x.total += t; x.n++; if (d.estat === 'emesa') x.pendent += t;
    m.set(d.clientId, x);
  }
  return m;
}
function pintaClients() {
  const q = $('c-cerca').value;
  const est = estadistiquesClients();
  const ll = D.clients.filter((c) => coincideix(q, c.nom, c.nif, c.poblacio, c.email, c.departament)).sort((a, b) => a.nom.localeCompare(b.nom));
  $('llista-clients').innerHTML = ll.map((c) => {
    const e = est.get(c.id);
    return `<li data-id="${esc(c.id)}"><div class="f-txt"><b>${esc(c.nom)}</b><small>${esc([c.nif, c.poblacio].filter(Boolean).join(' · ') || '—')}</small>${c.email ? `<small>${esc(c.email)}</small>` : ''}</div>
      <div class="f-dreta">${e ? `<b>${euros(eur(e.total))}</b><small>${esc(T_('{n} factures', { n: e.n }))}</small>${e.pendent ? `<small class="pendent">${esc(T_('Pendent: {x}', { x: euros(eur(e.pendent)) }))}</small>` : ''}` : ''}</div></li>`;
  }).join('');
  $('clients-buit').hidden = ll.length > 0;
  $('llista-clients').querySelectorAll('li').forEach((li) => { li.onclick = () => editaClient(D.clients.find((c) => c.id === li.dataset.id)); });
}

/** Formulari de client. Retorna el client desat (o null). */
export async function editaClient(c = null, inicial = {}) {
  const nou = !c; const x = c || nouClient(inicial);
  const html = `<div class="form">
    <label class="camp"><span>${T_('Nom o raó social')} *</span><input id="c-nom" value="${esc(x.nom)}"></label>
    <div class="dues"><label class="camp"><span>${T_('NIF / CIF')}</span><input id="c-nif" value="${esc(x.nif)}" spellcheck="false"></label>
    <label class="camp"><span>${T_('Departament o persona de contacte')}</span><input id="c-dep" value="${esc(x.departament)}"></label></div>
    <label class="camp"><span>${T_('Adreça')}</span><input id="c-adreca" value="${esc(x.adreca)}"></label>
    <div class="tres"><label class="camp"><span>${T_('Codi postal')}</span><input id="c-cp" value="${esc(x.cp)}" inputmode="numeric"></label>
    <label class="camp"><span>${T_('Població')}</span><input id="c-pob" value="${esc(x.poblacio)}"></label>
    <label class="camp"><span>${T_('Província')}</span><input id="c-prov" value="${esc(x.provincia)}"></label></div>
    <div class="tres"><label class="camp"><span>${T_('País')}</span><input id="c-pais" value="${esc(x.pais)}"></label>
    <label class="camp"><span>${T_('Correu electrònic')}</span><input id="c-email" type="email" value="${esc(x.email)}"></label>
    <label class="camp"><span>${T_('Telèfon')}</span><input id="c-tel" type="tel" value="${esc(x.telefon)}"></label></div>
    <div class="dues"><label class="camp"><span>${T_('Idioma de les factures')}</span><select id="c-idioma">${IDIOMES().map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></label>
    <label class="camp"><span>${T_('Retenció IRPF % (si cal)')}</span><input id="c-irpf" inputmode="decimal" value="${x.irpf == null ? '' : esc(perc(x.irpf))}" placeholder="${esc(T_("La de l'emissor"))}"></label></div>
    <label class="camp"><span>${T_('Notes internes (no surten a la factura)')}</span><textarea id="c-notes" rows="2">${esc(x.notes)}</textarea></label>
  </div>`;
  const acc = [{ text: T_('Cancel·la'), valor: null }, { text: T_('Desa'), valor: 'ok', primari: true }];
  if (!nou) acc.unshift({ text: T_('Elimina'), valor: 'elimina', perill: true });
  const v = await dialeg({
    titol: nou ? T_('Client nou') : T_('Client'), html, ample: true, accions: acc,
    enObrir: (cos) => { cos.querySelector('#c-idioma').value = x.idioma || ''; },
    valida: (v2, cos) => {
      if (v2 !== 'ok') return true;
      if (!val(cos, 'c-nom')) { avis(T_('Falta el nom del client.')); return false; }
      Object.assign(x, {
        nom: val(cos, 'c-nom'), nif: val(cos, 'c-nif').toUpperCase(), departament: val(cos, 'c-dep'), adreca: val(cos, 'c-adreca'), cp: val(cos, 'c-cp'),
        poblacio: val(cos, 'c-pob'), provincia: val(cos, 'c-prov'), pais: val(cos, 'c-pais'), email: val(cos, 'c-email'), telefon: val(cos, 'c-tel'),
        idioma: cos.querySelector('#c-idioma').value, irpf: val(cos, 'c-irpf') === '' ? null : numero(val(cos, 'c-irpf')), notes: cos.querySelector('#c-notes').value.trim(),
      });
      return true;
    },
  });
  if (v === 'elimina') {
    const usat = D.documents.some((d) => d.clientId === x.id);
    if (!(await confirma(T_('Elimina el client'), usat ? T_("«{n}» té documents. Les factures ja fetes es conserven (porten les dades copiades), però el client desapareixerà de la llista.", { n: esc(x.nom) }) : T_('Segur que vols eliminar «{n}»?', { n: esc(x.nom) }), T_('Elimina'), true))) return null;
    D.clients = D.clients.filter((c2) => c2.id !== x.id); await desa(); avis(T_('Client eliminat.')); pintaClients(); return null;
  }
  if (v !== 'ok') return null;
  if (nou) D.clients.push(x);
  await desa(); avis(nou ? T_('Client afegit.') : T_('Client desat.'));
  if (!$('v-clients').hidden) pintaClients();
  return x;
}

// ================= PRODUCTES =================
function pintaProductes() {
  const q = $('p-cerca').value;
  const ll = D.productes.filter((p) => coincideix(q, p.ref, p.nom)).sort((a, b) => String(a.ref || a.nom).localeCompare(String(b.ref || b.nom), undefined, { numeric: true }));
  $('llista-productes').innerHTML = ll.map((p) => `<li data-id="${esc(p.id)}"><span class="f-ref">${esc(p.ref || '·')}</span>
    <div class="f-txt"><b>${esc(p.nom)}</b><small>${esc(T_('IVA {p}%', { p: perc(p.iva) }))}${p.unitat ? ' · ' + esc(p.unitat) : ''}</small></div>
    <div class="f-dreta"><b>${euros(p.preu)}</b><small>${esc(T_('amb IVA: {x}', { x: euros(p.preu * (1 + p.iva / 100)) }))}</small></div></li>`).join('');
  $('productes-buit').hidden = ll.length > 0;
  $('llista-productes').querySelectorAll('li').forEach((li) => { li.onclick = () => editaProducte(D.productes.find((p) => p.id === li.dataset.id)); });
}

export async function editaProducte(p = null, inicial = {}) {
  const nou = !p; const x = p || nouProducte({ iva: D.emissors[0]?.ivaDefecte ?? 21, ...inicial });
  const html = `<div class="form">
    <div class="dues"><label class="camp"><span>${T_('Referència')}</span><input id="p-ref" value="${esc(x.ref)}" spellcheck="false" placeholder="EV, 001…"></label>
    <label class="camp"><span>${T_('Unitat (opcional)')}</span><input id="p-uni" value="${esc(x.unitat)}" placeholder="${esc(T_('u., h, kg…'))}"></label></div>
    <label class="camp"><span>${T_('Nom o descripció')} *</span><input id="p-nom" value="${esc(x.nom)}"></label>
    <span class="suau petit">${T_('IVA')}</span>
    <div class="xips" id="p-ives">${IVES.map((i) => `<button type="button" class="xip" data-iva="${i}">${perc(i)} %</button>`).join('')}<input id="p-iva" inputmode="decimal" class="sel-petit" style="width:80px" value="${esc(perc(x.iva))}"></div>
    <div class="dues"><label class="camp"><span>${T_('Preu sense IVA')} *</span><input id="p-preu" inputmode="decimal" value="${esc(String(x.preu).replace('.', ','))}"></label>
    <label class="camp"><span>${T_('Preu amb IVA (es calcula sol)')}</span><input id="p-pvp" inputmode="decimal"></label></div>
  </div>`;
  const acc = [{ text: T_('Cancel·la'), valor: null }, { text: T_('Desa'), valor: 'ok', primari: true }];
  if (!nou) acc.unshift({ text: T_('Elimina'), valor: 'elimina', perill: true });
  const v = await dialeg({
    titol: nou ? T_('Producte nou') : T_('Producte'), html, accions: acc,
    enObrir: (cos) => {
      const iva = cos.querySelector('#p-iva'), preu = cos.querySelector('#p-preu'), pvp = cos.querySelector('#p-pvp');
      const marca = () => cos.querySelectorAll('[data-iva]').forEach((b) => b.classList.toggle('activa', +b.dataset.iva === numero(iva.value)));
      const dePreu = () => { pvp.value = (Math.round(numero(preu.value) * (1 + numero(iva.value) / 100) * 100) / 100).toFixed(2).replace('.', ','); };
      const dePvp = () => { preu.value = String(Math.round(numero(pvp.value) / (1 + numero(iva.value) / 100) * 10000) / 10000).replace('.', ','); };
      cos.querySelectorAll('[data-iva]').forEach((b) => { b.onclick = () => { iva.value = b.dataset.iva; marca(); dePreu(); }; });
      iva.oninput = () => { marca(); dePreu(); }; preu.oninput = dePreu; pvp.oninput = dePvp;
      marca(); dePreu();
      if (!nou) setTimeout(() => cos.querySelector('#p-nom').focus(), 40);
    },
    valida: (v2, cos) => {
      if (v2 !== 'ok') return true;
      if (!val(cos, 'p-nom')) { avis(T_('Falta el nom del producte.')); return false; }
      const ref = val(cos, 'p-ref');
      if (ref && D.productes.some((o) => o !== x && pla(o.ref) === pla(ref))) { avis(T_('Ja hi ha un producte amb la referència «{r}».', { r: ref })); return false; }
      Object.assign(x, { ref, nom: val(cos, 'p-nom'), unitat: val(cos, 'p-uni'), preu: numero(val(cos, 'p-preu')), iva: numero(val(cos, 'p-iva')) });
      return true;
    },
  });
  if (v === 'elimina') {
    if (!(await confirma(T_('Elimina el producte'), T_('Segur que vols eliminar «{n}»? Les factures fetes no canvien.', { n: esc(x.nom) }), T_('Elimina'), true))) return null;
    D.productes = D.productes.filter((o) => o.id !== x.id); await desa(); avis(T_('Producte eliminat.')); pintaProductes(); return null;
  }
  if (v !== 'ok') return null;
  if (nou) D.productes.push(x);
  await desa(); avis(nou ? T_('Producte afegit.') : T_('Producte desat.'));
  if (!$('v-productes').hidden) pintaProductes();
  return x;
}

// ================= EMISSORS =================
function pintaEmissors() {
  const any = new Date().getFullYear();
  $('llista-emissors').innerHTML = D.emissors.map((e) => {
    const prox = formataNumero(e.serie.factura, any, ultimNum(e.id, 'factura', any) + 1, e.digits);
    return `<li data-id="${esc(e.id)}">${e.logo && /^data:image\//.test(e.logo) ? `<img class="f-logo" src="${esc(e.logo)}" alt="">` : '<span class="f-ref">' + esc((e.nom || '?').slice(0, 2).toUpperCase()) + '</span>'}
      <div class="f-txt"><b>${esc(e.nom)}</b><small>${esc([e.nif, e.poblacio].filter(Boolean).join(' · '))}</small><small>${esc(T_('Pròxima factura: {n}', { n: prox }))}</small></div></li>`;
  }).join('') || `<li class="buit suau">${esc(T_('Encara no hi ha cap emissor.'))}</li>`;
  $('llista-emissors').querySelectorAll('li[data-id]').forEach((li) => { li.onclick = () => editaEmissor(D.emissors.find((e) => e.id === li.dataset.id)); });
}

async function llegeixLogo() {
  const [f] = await triaFitxers({ accept: 'image/png,image/jpeg,image/webp', multiples: false });
  if (!f) return null;
  const bmp = await createImageBitmap(new Blob([f.dades], { type: f.tipus || 'image/png' }));
  const s = Math.min(1, 700 / bmp.width, 280 / bmp.height);
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/png');
}
const COLORS = ['#1F4E79', '#2E6B4F', '#7A2E3B', '#5B3A86', '#B5541B', '#2B2F36', '#00718F'];

export async function editaEmissor(e = null) {
  const nou = !e; const x = e || nouEmissor();
  const any = new Date().getFullYear();
  const prox = ultimNum(x.id, 'factura', any) + 1;
  let logo = x.logo; let color = x.color;
  const html = `<div class="form">
    <h3>${T_('Dades')}</h3>
    <div class="dues"><label class="camp"><span>${T_('Nom o raó social')} *</span><input id="e-nom" value="${esc(x.nom)}"></label>
    <label class="camp"><span>${T_('NIF / CIF')} *</span><input id="e-nif" value="${esc(x.nif)}" spellcheck="false"></label></div>
    <label class="camp"><span>${T_('Adreça')}</span><input id="e-adreca" value="${esc(x.adreca)}"></label>
    <div class="tres"><label class="camp"><span>${T_('Codi postal')}</span><input id="e-cp" value="${esc(x.cp)}" inputmode="numeric"></label>
    <label class="camp"><span>${T_('Població')}</span><input id="e-pob" value="${esc(x.poblacio)}"></label>
    <label class="camp"><span>${T_('Província')}</span><input id="e-prov" value="${esc(x.provincia)}"></label></div>
    <div class="tres"><label class="camp"><span>${T_('Telèfon')}</span><input id="e-tel" type="tel" value="${esc(x.telefon)}"></label>
    <label class="camp"><span>${T_('Correu electrònic')}</span><input id="e-email" type="email" value="${esc(x.email)}"></label>
    <label class="camp"><span>${T_('Web')}</span><input id="e-web" value="${esc(x.web)}"></label></div>
    <div class="dues"><label class="camp"><span>${T_('IBAN (per a les transferències)')}</span><input id="e-iban" value="${esc(x.iban)}" spellcheck="false" placeholder="ES00 0000 0000 0000 0000 0000"></label>
    <label class="camp"><span>${T_('Telèfon de Bizum')}</span><input id="e-bizum" value="${esc(x.bizum)}" inputmode="tel"></label></div>

    <h3>${T_('Aspecte de la factura')}</h3>
    <div class="logo-prev"><img id="e-logo-img" alt="" ${logo ? `src="${esc(logo)}"` : 'hidden'}><button type="button" id="e-logo">${T_('Tria el logo')}</button><button type="button" class="discret" id="e-logo-treu" ${logo ? '' : 'hidden'}>${T_('Treu-lo')}</button></div>
    <span class="suau petit">${T_('Color')}</span>
    <div class="colors" id="e-colors">${COLORS.map((c) => `<button type="button" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}<input type="color" id="e-color" value="${esc(color)}"></div>
    <label class="camp"><span>${T_('Text del peu (protecció de dades, registre mercantil…)')}</span><textarea id="e-peu" rows="3">${esc(x.peu)}</textarea></label>
    <button type="button" class="discret" id="e-rgpd">${T_('Posa-hi el text estàndard de protecció de dades')}</button>
    <label class="camp"><span>${T_('Observacions per defecte a les factures noves')}</span><input id="e-notes" value="${esc(x.notes)}" placeholder="${esc(T_('Gràcies per la vostra confiança.'))}"></label>

    <h3>${T_('Impostos i venciment per defecte')}</h3>
    <div class="tres"><label class="camp"><span>${T_('IVA per defecte %')}</span><input id="e-iva" inputmode="decimal" value="${esc(perc(x.ivaDefecte))}"></label>
    <label class="camp"><span>${T_('Retenció IRPF %')}</span><input id="e-irpf" inputmode="decimal" value="${esc(perc(x.irpf))}"></label>
    <label class="camp"><span>${T_('Dies per pagar')}</span><input id="e-dies" type="number" min="0" max="365" value="${+x.diesVenciment || 0}"></label></div>

    <h3>${T_('Numeració')}</h3>
    <p class="suau petit">${T_('{any} és l\'any de la factura i {num} el número. Cada any torna a començar per l\'1.')}</p>
    <div class="tres"><label class="camp"><span>${T_('Factures')}</span><input id="e-sf" value="${esc(x.serie.factura)}" spellcheck="false"></label>
    <label class="camp"><span>${T_('Pressupostos')}</span><input id="e-sp" value="${esc(x.serie.pressupost)}" spellcheck="false"></label>
    <label class="camp"><span>${T_('Rectificatives')}</span><input id="e-sr" value="${esc(x.serie.rectificativa)}" spellcheck="false"></label></div>
    <div class="dues"><label class="camp"><span>${T_('Xifres del número')}</span><input id="e-dig" type="number" min="1" max="8" value="${esc(x.digits)}"></label>
    <label class="camp"><span>${T_('Pròxim número de factura ({any})', { any })}</span><input id="e-prox" type="number" min="1" value="${prox}"><small id="e-prox-ex" data-no-t></small></label></div>
    <h3>VeriFactu</h3>
    <p class="suau petit">${T_("Quan sigui obligatori, activa-ho: cada factura emesa es registrarà encadenada, portarà el QR «VERI*FACTU» i s'enviarà a l'AEAT amb el teu certificat digital (Opcions → VeriFactu). Mentre estigui desactivat, les factures es fan com fins ara.")}</p>
    <label class="check"><input type="checkbox" id="e-qrt" ${x.qrTributari !== false ? 'checked' : ''}><span>${T_('Posa el codi QR tributari a les factures')}</span></label>
    <label class="check"><input type="checkbox" id="e-vf" ${x.verifactu?.actiu ? 'checked' : ''}><span>${T_('Activa VeriFactu per a aquest emissor')}</span></label>
    <label class="camp"><span>${T_('Entorn')}</span><select id="e-vf-entorn"><option value="proves">${T_("Proves de l'AEAT (no té validesa)")}</option><option value="real">${T_('Real (obligatori)')}</option></select></label>
  </div>`;
  const acc = [{ text: T_('Cancel·la'), valor: null }, { text: T_('Desa'), valor: 'ok', primari: true }];
  if (!nou && D.emissors.length > 1) acc.unshift({ text: T_('Elimina'), valor: 'elimina', perill: true });
  const v = await dialeg({
    titol: nou ? T_('Emissor nou') : x.nom || T_('Emissor'), html, ample: true, accions: acc,
    enObrir: (cos) => {
      const q = (s) => cos.querySelector(s);
      const marcaColor = () => cos.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('activa', b.dataset.c.toLowerCase() === color.toLowerCase()));
      cos.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { color = b.dataset.c; q('#e-color').value = color; marcaColor(); }; });
      q('#e-color').oninput = (ev) => { color = ev.target.value; marcaColor(); };
      marcaColor();
      q('#e-logo').onclick = async () => { try { const l = await llegeixLogo(); if (l) { logo = l; q('#e-logo-img').src = l; q('#e-logo-img').hidden = false; q('#e-logo-treu').hidden = false; } } catch { avis(T_("No s'ha pogut llegir la imatge.")); } };
      q('#e-logo-treu').onclick = () => { logo = ''; q('#e-logo-img').hidden = true; q('#e-logo-treu').hidden = true; };
      q('#e-rgpd').onclick = () => { q('#e-peu').value = PEU_RGPD[window.I18N.llengua] ? PEU_RGPD[window.I18N.llengua].replace('{email}', q('#e-email').value.trim() || '…') : PEU_RGPD.ca; };
      const ex = () => { q('#e-prox-ex').textContent = formataNumero(q('#e-sf').value || SERIE_DEFECTE.factura, any, +q('#e-prox').value || 1, +q('#e-dig').value || 4); };
      ['#e-sf', '#e-prox', '#e-dig'].forEach((s) => q(s).addEventListener('input', ex)); ex();
      q('#e-vf-entorn').value = x.verifactu?.entorn || 'proves';
    },
    valida: (v2, cos) => {
      if (v2 !== 'ok') return true;
      if (!val(cos, 'e-nom') || !val(cos, 'e-nif')) { avis(T_('Falten el nom o el NIF.')); return false; }
      const sf = val(cos, 'e-sf') || SERIE_DEFECTE.factura;
      if (!sf.includes('{num}')) { avis(T_('La numeració ha de portar {num}.')); return false; }
      Object.assign(x, {
        nom: val(cos, 'e-nom'), nif: val(cos, 'e-nif').toUpperCase(), adreca: val(cos, 'e-adreca'), cp: val(cos, 'e-cp'), poblacio: val(cos, 'e-pob'), provincia: val(cos, 'e-prov'),
        telefon: val(cos, 'e-tel'), email: val(cos, 'e-email'), web: val(cos, 'e-web'), iban: val(cos, 'e-iban').toUpperCase(), bizum: val(cos, 'e-bizum'),
        logo, color, peu: cos.querySelector('#e-peu').value.trim(), notes: val(cos, 'e-notes'),
        ivaDefecte: numero(val(cos, 'e-iva')), irpf: numero(val(cos, 'e-irpf')), diesVenciment: Math.max(0, +val(cos, 'e-dies') || 0),
        serie: { factura: sf, pressupost: val(cos, 'e-sp').includes('{num}') ? val(cos, 'e-sp') : SERIE_DEFECTE.pressupost, rectificativa: val(cos, 'e-sr').includes('{num}') ? val(cos, 'e-sr') : SERIE_DEFECTE.rectificativa },
        digits: Math.max(1, Math.min(8, +val(cos, 'e-dig') || 4)), qr: false, qrTributari: cos.querySelector('#e-qrt').checked,
        verifactu: { actiu: cos.querySelector('#e-vf').checked, entorn: cos.querySelector('#e-vf-entorn').value, des: x.verifactu?.des || (cos.querySelector('#e-vf').checked ? new Date().toISOString().slice(0, 10) : '') },
      });
      const p2 = Math.max(1, +val(cos, 'e-prox') || 1);
      if (p2 !== prox) {
        const ult = D.documents.filter((d) => d.emissorId === x.id && d.tipus === 'factura' && d.any === any && d.estat !== 'esborrany').reduce((m, d) => Math.max(m, d.num), 0);
        if (p2 <= ult) { avis(T_('Ja hi ha la factura número {n} d\'aquest any: el pròxim ha de ser més gran.', { n: ult })); return false; }
        posaProxim(x.id, 'factura', any, p2);
      }
      return true;
    },
  });
  if (v === 'elimina') {
    if (D.documents.some((d) => d.emissorId === x.id)) { avis(T_('No es pot eliminar: té documents fets.'), 5000); return null; }
    if (!(await confirma(T_('Elimina l\'emissor'), T_('Segur que vols eliminar «{n}»?', { n: esc(x.nom) }), T_('Elimina'), true))) return null;
    D.emissors = D.emissors.filter((o) => o.id !== x.id); await desa(); pintaEmissors(); return null;
  }
  if (v !== 'ok') return null;
  if (nou) D.emissors.push(x);
  await desa(); avis(T_('Dades desades.'));
  if (!$('v-emissors').hidden) pintaEmissors();
  return x;
}

export function lliga() {
  registra('clients', pintaClients); registra('productes', pintaProductes); registra('emissors', pintaEmissors);
  $('c-cerca').oninput = pintaClients; $('p-cerca').oninput = pintaProductes;
  $('b-client-nou').onclick = () => editaClient(); $('b-producte-nou').onclick = () => editaProducte(); $('b-emissor-nou').onclick = () => editaEmissor();
}
