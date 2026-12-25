// Enviar factures per correu.
//  - Escriptori amb el correu configurat (Opcions): s'envia directament (SMTP des del procés d'Electron), amb el PDF adjunt.
//  - Android / navegadors que ho permeten: menú de compartir del sistema (Gmail, Outlook, WhatsApp…) amb el PDF.
//  - Si no: es desa el PDF i s'obre el programa de correu amb l'assumpte i el text (el PDF s'hi ha d'adjuntar a mà).
import { T_, esc, avis, dialeg, llegeix, progres } from './util.js';
import { ESC, comparteix, potCompartir, desaFitxer, obreExtern, llegeixSecret } from './plataforma.js';
import { totals, eur } from './calcul.js';
import { nomPdf, TXT } from './genera.js';
import * as MS from './microsoft.js';

export const PLANTILLES = {
  ca: { assumpte: '{tipus} {numero} - {emissor}', cos: 'Hola,\n\nUs envio {tipus_art} {numero} del {data}, per un import de {total}.\n\nSalutacions,\n{emissor}' },
  es: { assumpte: '{tipus} {numero} - {emissor}', cos: 'Hola,\n\nOs envío {tipus_art} {numero} del {data}, por un importe de {total}.\n\nSaludos,\n{emissor}' },
  fr: { assumpte: '{tipus} {numero} - {emissor}', cos: 'Bonjour,\n\nVeuillez trouver ci-joint {tipus_art} {numero} du {data}, d’un montant de {total}.\n\nCordialement,\n{emissor}' },
  en: { assumpte: '{tipus} {numero} - {emissor}', cos: 'Hello,\n\nPlease find attached {tipus_art} {numero} dated {data}, for a total of {total}.\n\nKind regards,\n{emissor}' },
};
export const RECORDATORI = {
  ca: { assumpte: 'Recordatori: {tipus} {numero} pendent de pagament', cos: "Hola,\n\nUs recordem que {tipus_art} {numero} del {data}, per un import de {total}, va vèncer el {venciment} i encara no ens consta com a pagada. Us la tornem a adjuntar.\n\nSi ja l'heu pagada, no en feu cas.\n\nSalutacions,\n{emissor}" },
  es: { assumpte: 'Recordatorio: {tipus} {numero} pendiente de pago', cos: 'Hola,\n\nOs recordamos que {tipus_art} {numero} del {data}, por un importe de {total}, venció el {venciment} y todavía no nos consta como pagada. Os la volvemos a adjuntar.\n\nSi ya la habéis pagado, no hagáis caso de este mensaje.\n\nSaludos,\n{emissor}' },
  fr: { assumpte: 'Rappel : {tipus} {numero} en attente de paiement', cos: 'Bonjour,\n\nNous vous rappelons que {tipus_art} {numero} du {data}, d’un montant de {total}, était due le {venciment} et ne figure pas encore comme réglée. Vous la trouverez à nouveau ci-jointe.\n\nSi vous l’avez déjà réglée, merci de ne pas tenir compte de ce message.\n\nCordialement,\n{emissor}' },
  en: { assumpte: 'Reminder: {tipus} {numero} awaiting payment', cos: 'Hello,\n\nThis is a reminder that {tipus_art} {numero} dated {data}, for {total}, was due on {venciment} and has not been paid yet. Please find it attached again.\n\nIf you have already paid it, please ignore this message.\n\nKind regards,\n{emissor}' },
};
const ARTICLES = {
  ca: { factura: 'la factura', pressupost: 'el pressupost', rectificativa: 'la factura rectificativa' },
  es: { factura: 'la factura', pressupost: 'el presupuesto', rectificativa: 'la factura rectificativa' },
  fr: { factura: 'la facture', pressupost: 'le devis', rectificativa: 'la facture rectificative' },
  en: { factura: 'invoice', pressupost: 'quote', rectificativa: 'corrective invoice' },
};
export const VARIABLES = ['{tipus}', '{tipus_art}', '{numero}', '{client}', '{total}', '{data}', '{venciment}', '{emissor}'];

const dataDoc = (iso) => { const [y, m, d] = String(iso || '').split('-'); return y ? `${d}/${m}/${y}` : ''; };
function omple(s, doc) {
  const lang = TXT[doc.idioma] ? doc.idioma : 'ca'; const L = TXT[lang];
  const tipus = (L[doc.tipus] || L.factura).toLowerCase().replace(/^./, (c) => c.toUpperCase());
  const v = {
    tipus, tipus_art: ARTICLES[lang][doc.tipus] || tipus.toLowerCase(), numero: doc.numero || '', client: doc.client?.nom || '',
    total: new Intl.NumberFormat(lang, { style: 'currency', currency: 'EUR' }).format(eur(totals(doc).total)), data: dataDoc(doc.data), venciment: dataDoc(doc.venciment), emissor: doc.emissor?.nom || '',
  };
  return String(s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
}
/** Plantilla a fer servir per a un document: la personalitzada (Opcions) o la de l'idioma del document. */
export function plantilla(doc, recordatori = false) {
  if (recordatori) { const r = RECORDATORI[doc.idioma] || RECORDATORI.ca; return { assumpte: omple(r.assumpte, doc), cos: omple(r.cos, doc) }; }
  const p = llegeix('prefs', {});
  const d = PLANTILLES[doc.idioma] || PLANTILLES.ca;
  return { assumpte: omple(p.assumpte || d.assumpte, doc), cos: omple(p.cos || d.cos, doc) };
}
export const smtpConfig = () => llegeix('smtp', null);
const potSmtp = () => !!(ESC?.enviaCorreu && smtpConfig()?.servidor && smtpConfig()?.usuari);

/** Envia. Retorna {a, via} si s'ha enviat (o s'ha obert el programa per fer-ho), o null. */
export const metode = () => llegeix('correuMetode', 'microsoft');
export async function envia(doc, pdf, { recordatori = false } = {}) {
  const pl = plantilla(doc, recordatori);
  if (MS.disponible() && !MS.connectat()) await MS.carrega();
  const usaMs = MS.disponible() && MS.connectat() && metode() === 'microsoft';
  const modo = usaMs ? 'microsoft' : potSmtp() ? 'smtp' : potCompartir() ? 'comparteix' : 'mailto';
  const cfg = smtpConfig();
  const directe = modo === 'smtp' || modo === 'microsoft';
  const info = directe ? T_("S'enviarà des de {c} amb el PDF adjunt.", { c: esc(modo === 'microsoft' ? MS.compte()?.correu : cfg.usuari) })
    : modo === 'comparteix' ? T_("S'obrirà el menú de compartir: tria l'app de correu (o WhatsApp…). El PDF ja hi anirà adjunt.")
      : ESC ? T_('Es desarà el PDF i s\'obrirà el teu programa de correu: hauràs d\'adjuntar-hi el PDF. Per enviar-lo directament, configura el correu a Opcions.')
        : T_('Es baixarà el PDF i s\'obrirà el teu programa de correu: hauràs d\'adjuntar-hi el PDF.');
  const html = `<div class="form">
    <label class="camp"><span>${T_('Per a')}</span><input id="m-a" type="email" multiple value="${esc(doc.client?.email || '')}" placeholder="client@exemple.com"></label>
    ${directe ? `<label class="camp"><span>${T_('Còpia a (opcional)')}</span><input id="m-cc" type="email" multiple></label>` : ''}
    <label class="camp"><span>${T_('Assumpte')}</span><input id="m-ass" value="${esc(pl.assumpte)}"></label>
    <label class="camp"><span>${T_('Text')}</span><textarea id="m-cos" rows="8">${esc(pl.cos)}</textarea></label>
    <p class="suau petit">📎 ${esc(nomPdf(doc))}</p>
    <p class="avis-box petit">${info}</p></div>`;
  let dades = null;
  const v = await dialeg({
    titol: recordatori ? T_('Recordatori de {n}', { n: doc.numero }) : T_('Envia {n}', { n: doc.numero }), html, ample: true,
    accions: [{ text: T_('Cancel·la'), valor: null }, { text: directe ? T_('Envia') : modo === 'comparteix' ? T_('Comparteix') : T_('Obre el correu'), valor: 'ok', primari: true }],
    valida: (x, cos) => {
      const a = cos.querySelector('#m-a').value.trim();
      if (directe && !/^[^@\s]+@[^@\s]+\.[^@\s]+/.test(a)) { avis(T_('Falta el correu del destinatari.')); return false; }
      dades = { a, cc: cos.querySelector('#m-cc')?.value.trim() || '', assumpte: cos.querySelector('#m-ass').value, cos: cos.querySelector('#m-cos').value };
      return true;
    },
  });
  if (v !== 'ok' || !dades) return null;
  const nom = nomPdf(doc);
  if (modo === 'microsoft') {
    progres.obre(T_('Enviant…'), dades.a);
    try {
      await MS.envia({ a: dades.a, cc: dades.cc, assumpte: dades.assumpte, text: dades.cos, adjunts: [{ nom, dades: pdf, tipus: 'application/pdf' }] });
      progres.tanca(); avis(T_('Enviada a {a}.', { a: dades.a }), 4000);
      return { a: dades.a, via: 'microsoft' };
    } catch (e) {
      progres.tanca();
      await dialeg({ titol: T_("No s'ha pogut enviar"), html: `<p class="err">${esc(e.message || e)}</p>` });
      return null;
    }
  }
  if (modo === 'smtp') {
    progres.obre(T_('Enviant…'), dades.a);
    try {
      const pass = await llegeixSecret('smtp');
      await ESC.enviaCorreu({ ...cfg, contrasenya: pass || '', a: dades.a, cc: dades.cc, bcc: cfg.copia ? cfg.usuari : '', assumpte: dades.assumpte, text: dades.cos, adjunts: [{ nom, dades: pdf, tipus: 'application/pdf' }] });
      progres.tanca(); avis(T_('Enviada a {a}.', { a: dades.a }), 4000);
      return { a: dades.a, via: 'smtp' };
    } catch (e) {
      progres.tanca();
      await dialeg({ titol: T_("No s'ha pogut enviar"), html: `<p class="err">${esc(e.message || e)}</p><p class="suau petit">${esc(T_('Revisa el correu a Opcions (servidor, usuari i contrasenya d\'aplicació).'))}</p>` });
      return null;
    }
  }
  if (modo === 'comparteix') {
    try { await comparteix([{ nom, dades: pdf, tipus: 'application/pdf' }], { titol: dades.assumpte, text: dades.cos }); return { a: dades.a, via: 'comparteix' }; } catch (e) { avis(e.message || String(e)); return null; }
  }
  const on = await desaFitxer(pdf, nom, 'application/pdf', 'Factures');
  if (!on) return null;
  if (ESC && on) ESC.mostraFitxer?.(on);
  obreExtern(`mailto:${encodeURIComponent(dades.a).replace(/%40/g, '@').replace(/%2C/g, ',')}?subject=${encodeURIComponent(dades.assumpte)}&body=${encodeURIComponent(dades.cos)}`);
  return { a: dades.a, via: 'mailto' };
}

// ---------- configuració SMTP (Opcions, només escriptori) ----------
export const SERVEIS = {
  gmail: { nom: 'Gmail', servidor: 'smtp.gmail.com', port: 465, seguretat: 'ssl' },
  outlook: { nom: 'Outlook / Hotmail', servidor: 'smtp-mail.outlook.com', port: 587, seguretat: 'starttls' },
  yahoo: { nom: 'Yahoo', servidor: 'smtp.mail.yahoo.com', port: 465, seguretat: 'ssl' },
  altre: { nom: '', servidor: '', port: 587, seguretat: 'starttls' },
};
