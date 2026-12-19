// Font de correu real: Microsoft Graph (Hotmail / Outlook.com). font(idCompte) en fa una per compte, amb la mateixa interfície que demo.js:
//   missatgesAmbAdjunts(desde, fins, opc) · missatgesSenseAdjunt(desde, fins, paraules, opc)
//   adjunts(id) · bytes(id, aid) · envia({a, cc, assumpte, html, fitxers}, progres)
import { T_, espera, b64De } from './util.js';
import { token } from './compte.js';

const G = 'https://graph.microsoft.com/v1.0';
const MAX_INLINE = 2.7 * 1024 * 1024;     // sendMail en una sola petició: màx. 4 MB (en base64)
const TROS = 320 * 1024 * 10;             // trossos de pujada (múltiple de 320 KB)

/** Font de correu d'un compte connectat (id de compte.js). */
export function font(idCompte) {
  let forca = false;
  async function crida(metode, cami, { cos, tipus = 'json', cap = {} } = {}, intent = 0) {
    const tk = await token(idCompte, intent === 1 && forca);
    const headers = { Authorization: 'Bearer ' + tk, ...cap };
    let body;
    if (cos !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(cos); }
    let r;
    try { r = await fetch(cami.startsWith('http') ? cami : G + cami, { method: metode, headers, body }); } catch (e) {
      if (intent < 3) { await espera(1500 * (intent + 1)); return crida(metode, cami, { cos, tipus, cap }, intent + 1); }
      throw new Error(T_("No hi ha connexió amb Microsoft. Tens connexió a Internet?"));
    }
    if ((r.status === 429 || r.status === 503 || r.status === 504) && intent < 5) {
      const s = +r.headers.get('Retry-After') || 2 ** intent;
      await espera(Math.min(30, s) * 1000);
      return crida(metode, cami, { cos, tipus, cap }, intent + 1);
    }
    if (r.status === 401 && intent === 0) { forca = true; try { return await crida(metode, cami, { cos, tipus, cap }, 1); } finally { forca = false; } }
    if (!r.ok) {
      let msg = 'HTTP ' + r.status;
      try { const j = await r.json(); msg = j.error?.message || msg; } catch { /* res */ }
      const e = new Error(msg); e.status = r.status; throw e;
    }
    if (r.status === 202 || r.status === 204) return null;
    if (tipus === 'bytes') return new Uint8Array(await r.arrayBuffer());
    return r.json();
  }

  async function totes(cami, max = 5000) {
    const out = []; let url = cami;
    while (url && out.length < max) {
      const j = await crida('GET', url);
      out.push(...(j.value || []));
      url = j['@odata.nextLink'] || null;
    }
    return out;
  }

  const SELECT = 'id,subject,from,receivedDateTime,bodyPreview,parentFolderId,webLink,hasAttachments';
  const missatge = (m) => ({
    id: m.id, assumpte: m.subject || '', data: m.receivedDateTime, previ: m.bodyPreview || '', carpeta: m.parentFolderId, webLink: m.webLink,
    de: { nom: m.from?.emailAddress?.name || '', adreca: (m.from?.emailAddress?.address || '').toLowerCase() }, ambAdjunts: !!m.hasAttachments,
  });

  /** Carpetes on no s'ha de buscar (enviats, esborranys, sortida; i paperera / brossa segons opcions). */
  async function excloses(opc) {
    const noms = ['sentitems', 'drafts', 'outbox'];
    if (!opc.paperera) noms.push('deleteditems');
    if (!opc.brossa) noms.push('junkemail');
    const ids = new Set();
    await Promise.all(noms.map(async (n) => { try { ids.add((await crida('GET', `/me/mailFolders/${n}?$select=id`)).id); } catch { /* no existeix */ } }));
    return ids;
  }

  async function missatgesAmbAdjunts(desde, fins, opc = {}) {
    const exc = await excloses(opc);
    const f = `receivedDateTime ge ${desde.toISOString()} and receivedDateTime lt ${fins.toISOString()} and hasAttachments eq true`;
    const l = await totes(`/me/messages?$filter=${encodeURIComponent(f)}&$orderby=receivedDateTime desc&$select=${SELECT}&$top=100`);
    return l.filter((m) => !exc.has(m.parentFolderId)).map(missatge);
  }

  /** Correus del període que parlen de factures però no porten PDF (factures per enllaç). */
  async function missatgesSenseAdjunt(desde, fins, paraules, opc = {}) {
    const exc = await excloses(opc);
    const d = (x) => x.toISOString().slice(0, 10);
    const fi = new Date(fins.getTime() - 1);
    const kql = `(${paraules.map((p) => p.replace(/["()]/g, '')).join(' OR ')}) AND received>=${d(desde)} AND received<=${d(fi)}`;
    let l = [];
    try { l = await totes(`/me/messages?$search=${encodeURIComponent('"' + kql + '"')}&$select=${SELECT}&$top=100`, 600); } catch (e) { console.warn('cerca', e); return []; }
    return l.filter((m) => !exc.has(m.parentFolderId)).map(missatge)
      .filter((m) => { const t = new Date(m.data); return t >= desde && t < fins; });
  }

  async function adjunts(id) {
    const l = await totes(`/me/messages/${id}/attachments?$select=id,name,contentType,size,isInline`);
    return l.filter((a) => /fileAttachment/i.test(a['@odata.type'] || ''))
      .map((a) => ({ id: a.id, nom: a.name || 'adjunt', tipus: a.contentType || '', mida: a.size || 0, inline: !!a.isInline }));
  }

  const bytes = (id, aid) => crida('GET', `/me/messages/${id}/attachments/${aid}/$value`, { tipus: 'bytes' });

  /** Envia un correu amb adjunts. Si pesen més de ~2,7 MB, fa un esborrany i hi puja els adjunts per trossos. */
  async function envia({ a, cc = [], assumpte, html, fitxers }, progres = () => {}) {
    const adr = (l) => l.map((x) => ({ emailAddress: { address: x } }));
    const msg = { subject: assumpte, body: { contentType: 'HTML', content: html }, toRecipients: adr(a), ccRecipients: adr(cc) };
    const total = fitxers.reduce((s, f) => s + f.dades.length, 0);
    const adjunt = (f) => ({ '@odata.type': '#microsoft.graph.fileAttachment', name: f.nom, contentType: f.tipus || 'application/octet-stream', contentBytes: b64De(f.dades) });
    if (total <= MAX_INLINE) {
      progres(0.3);
      await crida('POST', '/me/sendMail', { cos: { message: { ...msg, attachments: fitxers.map(adjunt) }, saveToSentItems: true } });
      progres(1);
      return;
    }
    const esb = await crida('POST', '/me/messages', { cos: msg });
    try {
      let fet = 0;
      for (const f of fitxers) {
        if (f.dades.length < MAX_INLINE) {
          await crida('POST', `/me/messages/${esb.id}/attachments`, { cos: adjunt(f) });
        } else {
          const s = await crida('POST', `/me/messages/${esb.id}/attachments/createUploadSession`, {
            cos: { AttachmentItem: { attachmentType: 'file', name: f.nom, size: f.dades.length, contentType: f.tipus || 'application/octet-stream' } },
          });
          for (let o = 0; o < f.dades.length; o += TROS) {
            const t = f.dades.subarray(o, o + TROS);
            let r; let k = 0;
            for (;;) {
              r = await fetch(s.uploadUrl, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream', 'Content-Range': `bytes ${o}-${o + t.length - 1}/${f.dades.length}` }, body: t }).catch(() => null);
              if (r && (r.ok || r.status === 201)) break;
              if (++k > 3) throw new Error(T_("No s'ha pogut pujar l'adjunt {n}.", { n: f.nom }));
              await espera(1500 * k);
            }
            progres((fet + o + t.length) / total * 0.95);
          }
        }
        fet += f.dades.length;
        progres(fet / total * 0.95);
      }
      await crida('POST', `/me/messages/${esb.id}/send`);
      progres(1);
    } catch (e) {
      try { await crida('DELETE', `/me/messages/${esb.id}`); } catch { /* res */ }
      throw e;
    }
  }

  return { nom: 'graph', compte: idCompte, missatgesAmbAdjunts, missatgesSenseAdjunt, adjunts, bytes, envia };
}
