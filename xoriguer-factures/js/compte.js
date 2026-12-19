// Inici de sessió amb un compte de Microsoft (Hotmail, Outlook.com, Live, MSN) amb OAuth 2.0 + PKCE.
// L'app no veu mai la contrasenya: Microsoft li dona una «fitxa» per llegir el correu i enviar-ne.
// Hi pot haver diversos comptes connectats alhora: la cerca els mira tots i l'enviament surt del «principal».
//   Escriptori: finestra pròpia d'inici de sessió (redirect …/oauth2/nativeclient, l'agafa main.js).
//   Android:    navegador del sistema → cat.xoriguer.factures://auth (intent-filter de l'AndroidManifest).
//   Web:        redirecció a la mateixa pàgina (plataforma «SPA» del registre).
import { T_, llegeix, desa } from './util.js';
import { ESC, NATIU, P, postForm, desaSecret, llegeixSecret } from './plataforma.js';

/** Identificador de l'app registrada a Microsoft Entra (portal.azure.com). Es pot canviar a Opcions › Avançat. */
export const CLIENT_ID_DEFECTE = '3fd83da9-c488-497f-ad58-d9fd5d12320d'; // registrat el 17/11/2026 (portal.azure.com, només comptes personals)
export const REDIRECT_ESCRIPTORI = 'https://login.microsoftonline.com/common/oauth2/nativeclient';
export const REDIRECT_ANDROID = 'cat.xoriguer.factures://auth';
export const redirectWeb = () => location.origin + location.pathname;
const SCOPES = 'offline_access openid profile email User.Read Mail.ReadWrite Mail.Send';

export const clientId = () => (llegeix('clientId', '') || CLIENT_ID_DEFECTE).trim();
const autoritat = () => `https://login.microsoftonline.com/${llegeix('inquili', 'consumers') || 'consumers'}/oauth2/v2.0/`;
const redirect = () => (ESC ? REDIRECT_ESCRIPTORI : NATIU ? REDIRECT_ANDROID : redirectWeb());

/** Comptes connectats: [{id, access, exp, refresh, correu, nom}] (secret 'comptes'; abans n'hi havia un de sol a 'compte'). */
let llista = [];

const b64url = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const aleatori = (n) => b64url(crypto.getRandomValues(new Uint8Array(n)));
async function repte(verificador) {
  return b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador))));
}

const desaTots = () => desaSecret('comptes', llista.length ? llista : null);
const public_ = (c) => (c ? { id: c.id, correu: c.correu, nom: c.nom } : null);
const busca = (id) => llista.find((c) => c.id === id) || null;

export async function carrega() {
  const l = await llegeixSecret('comptes');
  llista = Array.isArray(l) ? l.filter((c) => c?.refresh && c.id) : [];
  // versions d'abans de la 1.2.1: un sol compte
  const vell = await llegeixSecret('compte');
  if (vell?.refresh) {
    if (!llista.some((c) => igual(c.correu, vell.correu))) llista.unshift({ ...vell, id: aleatori(6) });
    await desaTots(); await desaSecret('compte', null);
  }
  return tots();
}
const igual = (a, b) => !!a && String(a).toLowerCase() === String(b || '').toLowerCase();
export const connectat = () => llista.length > 0;
/** Tots els comptes connectats ({id, correu, nom}), el principal primer. */
export const tots = () => { const p = principal(); return [p, ...llista.filter((c) => c !== p)].filter(Boolean).map(public_); };
/** El compte des d'on s'envia (el triat a l'última tramesa o, si no, el primer). */
function principal() { return busca(llegeix('compteEnvia', '')) || llista[0] || null; }
export const posaPrincipal = (id) => { if (busca(id)) desa('compteEnvia', id); };
/** Dades d'un compte (o del principal). */
export const dades = (id) => public_(id ? busca(id) : principal());

/** Error amb codi: 'sense-client' (cal registrar l'app), 'cancel·lat', 'cal-iniciar' (sessió caducada). */
function error(codi, text) { const e = new Error(text || codi); e.codi = codi; return e; }

/** Obre l'inici de sessió. Al web, la pàgina se'n va i torna amb ?code=… (completaRetorn). */
export async function iniciaSessio() {
  if (!clientId()) throw error('sense-client');
  const verificador = aleatori(48);
  const estat = aleatori(16);
  const url = autoritat() + 'authorize?' + new URLSearchParams({
    client_id: clientId(), response_type: 'code', redirect_uri: redirect(), response_mode: 'query',
    scope: SCOPES, state: estat, code_challenge: await repte(verificador), code_challenge_method: 'S256', prompt: 'select_account',
  });
  let retorn = null;
  if (ESC) retorn = await ESC.iniciaSessio(url, REDIRECT_ESCRIPTORI);
  else if (NATIU) retorn = await esperaRetornAndroid(url);
  else {
    sessionStorage.setItem('xf.pkce', JSON.stringify({ verificador, estat }));
    location.assign(url);
    return new Promise(() => {}); // la pàgina canvia
  }
  if (!retorn) throw error('cancel·lat', T_("S'ha cancel·lat l'inici de sessió."));
  return bescanvia(retorn, verificador, estat);
}

function esperaRetornAndroid(url) {
  return new Promise((resol) => {
    let fet = false; const subs = [];
    const acaba = (v) => { if (fet) return; fet = true; subs.forEach((s) => s.then?.((h) => h.remove()).catch?.(() => {})); resol(v); };
    subs.push(P.App.addListener('appUrlOpen', (d) => { if (String(d.url || '').startsWith(REDIRECT_ANDROID)) { P.Browser?.close().catch(() => {}); acaba(d.url); } }));
    // si l'usuari tanca el navegador sense acabar
    subs.push(P.Browser.addListener('browserFinished', () => setTimeout(() => acaba(null), 1500)));
    P.Browser.open({ url, presentationStyle: 'fullscreen' }).catch(() => acaba(null));
  });
}

/** Web: en carregar la pàgina, si tornem de Microsoft amb ?code=… acaba l'inici de sessió. */
export async function completaRetorn() {
  const q = new URLSearchParams(location.search);
  if (!q.has('code') && !q.has('error')) return false;
  const pk = JSON.parse(sessionStorage.getItem('xf.pkce') || 'null');
  sessionStorage.removeItem('xf.pkce');
  history.replaceState(null, '', location.pathname);
  if (!pk) return false;
  await bescanvia(location.origin + location.pathname + '?' + q.toString(), pk.verificador, pk.estat);
  return true;
}

async function bescanvia(urlRetorn, verificador, estat) {
  const q = new URL(urlRetorn.replace(/^cat\.xoriguer\.factures:/, 'https:')).searchParams;
  if (q.get('error')) {
    if (/access_denied|consent_required|user_cancel/i.test(q.get('error'))) throw error('cancel·lat', T_("No s'ha donat permís a l'app."));
    throw error('microsoft', q.get('error_description') || q.get('error'));
  }
  if (q.get('state') !== estat) throw error('microsoft', T_('Resposta de Microsoft no vàlida. Torna-ho a provar.'));
  const r = await postForm(autoritat() + 'token', {
    client_id: clientId(), grant_type: 'authorization_code', code: q.get('code'), redirect_uri: redirect(), code_verifier: verificador, scope: SCOPES,
  });
  if (!r.json.access_token) throw error('microsoft', r.json.error_description || r.json.error || 'HTTP ' + r.status);
  const fitxa = { access: r.json.access_token, exp: Date.now() + (r.json.expires_in || 3600) * 1000, refresh: r.json.refresh_token };
  // qui és
  try {
    const jo = await (await fetch('https://graph.microsoft.com/v1.0/me?$select=displayName,mail,userPrincipalName', { headers: { Authorization: 'Bearer ' + fitxa.access } })).json();
    fitxa.nom = jo.displayName || ''; fitxa.correu = jo.mail || jo.userPrincipalName || '';
  } catch { /* res */ }
  // si el compte ja hi era, en renova la fitxa; si no, l'afegeix
  const ja = llista.find((c) => igual(c.correu, fitxa.correu));
  if (ja) Object.assign(ja, fitxa); else llista.push({ id: aleatori(6), ...fitxa });
  await desaTots();
  return public_(ja || llista[llista.length - 1]);
}

const renovant = new Map(); // id → promesa (una sola renovació alhora per compte)
const caducats = new Map(); // id → error (perquè les peticions que esperaven diguin quin compte ha caducat)

/** Fitxa d'accés vàlida del compte id (la renova si cal). */
export async function token(id, forca = false) {
  const fitxa = busca(id);
  if (!fitxa?.refresh) throw caducats.get(id) || error('cal-iniciar', T_('Cal tornar a iniciar la sessió.'));
  if (!forca && fitxa.access && Date.now() < fitxa.exp - 90e3) return fitxa.access;
  if (!renovant.has(id)) renovant.set(id, renova(id, fitxa).finally(() => renovant.delete(id)));
  return renovant.get(id);
}
async function renova(id, fitxa) {
  const r = await postForm(autoritat() + 'token', { client_id: clientId(), grant_type: 'refresh_token', refresh_token: fitxa.refresh, scope: SCOPES });
  if (!r.json.access_token) {
    if (/invalid_grant|interaction_required/i.test(r.json.error || '')) {
      await tancaSessio(id);
      const e = error('cal-iniciar', T_('La sessió de {c} ha caducat. Torna a iniciar-la.', { c: fitxa.correu || '' })); e.correu = fitxa.correu;
      caducats.set(id, e); throw e;
    }
    throw error('microsoft', r.json.error_description || r.json.error || 'HTTP ' + r.status);
  }
  fitxa.access = r.json.access_token; fitxa.exp = Date.now() + (r.json.expires_in || 3600) * 1000;
  if (r.json.refresh_token) fitxa.refresh = r.json.refresh_token;
  await desaTots();
  return fitxa.access;
}

/** Tanca la sessió d'un compte (o de tots, sense id). */
export async function tancaSessio(id) {
  llista = id ? llista.filter((c) => c.id !== id) : [];
  await desaTots();
  await desaSecret('compte', null);
  // les galetes de Microsoft de la finestra d'inici de sessió, només quan ja no queda cap compte
  if (!llista.length) { try { await ESC?.esborraSessio?.(); } catch { /* res */ } }
}
