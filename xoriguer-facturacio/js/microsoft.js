// Enviar factures amb un compte de Microsoft (Hotmail, Outlook.com, Live) a través de Microsoft Graph, només a l'app de Windows.
// OAuth 2.0 + PKCE: l'app no veu mai la contrasenya. Es fa servir el mateix registre d'aplicació que Xoriguer Factures
// (portal.azure.com, «només comptes personals», redirecció …/oauth2/nativeclient) amb el permís Mail.Send.
import { T_ } from './util.js';
import { ESC, desaSecret, llegeixSecret, b64 } from './plataforma.js';

export const CLIENT_ID = '3fd83da9-c488-497f-ad58-d9fd5d12320d';
const REDIRECT = 'https://login.microsoftonline.com/common/oauth2/nativeclient';
const AUTORITAT = 'https://login.microsoftonline.com/consumers/oauth2/v2.0/';
const SCOPES = 'offline_access openid profile email User.Read Mail.Send';

let fitxa = null; // {access, exp, refresh, correu, nom}
const b64url = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const aleatori = (n) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const repte = async (v) => b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))));

export const disponible = () => !!ESC?.iniciaSessio;
export async function carrega() { fitxa = await llegeixSecret('microsoft'); return fitxa; }
export const connectat = () => !!fitxa?.refresh;
export const compte = () => (fitxa ? { correu: fitxa.correu, nom: fitxa.nom } : null);

async function post(params) {
  const r = await ESC.postForm(AUTORITAT + 'token', new URLSearchParams(params).toString());
  return { status: r.status, json: JSON.parse(r.text || '{}') };
}

export async function iniciaSessio() {
  const verificador = aleatori(48); const estat = aleatori(16);
  const url = AUTORITAT + 'authorize?' + new URLSearchParams({
    client_id: CLIENT_ID, response_type: 'code', redirect_uri: REDIRECT, response_mode: 'query', scope: SCOPES,
    state: estat, code_challenge: await repte(verificador), code_challenge_method: 'S256', prompt: 'select_account',
  });
  const retorn = await ESC.iniciaSessio(url, REDIRECT);
  if (!retorn) throw new Error(T_("S'ha cancel·lat l'inici de sessió."));
  const q = new URL(retorn).searchParams;
  if (q.get('error')) throw new Error(q.get('error_description') || q.get('error'));
  if (q.get('state') !== estat) throw new Error(T_('Resposta de Microsoft no vàlida. Torna-ho a provar.'));
  const r = await post({ client_id: CLIENT_ID, grant_type: 'authorization_code', code: q.get('code'), redirect_uri: REDIRECT, code_verifier: verificador, scope: SCOPES });
  if (!r.json.access_token) throw new Error(r.json.error_description || r.json.error || 'HTTP ' + r.status);
  fitxa = { access: r.json.access_token, exp: Date.now() + (r.json.expires_in || 3600) * 1000, refresh: r.json.refresh_token };
  try {
    const jo = await (await fetch('https://graph.microsoft.com/v1.0/me?$select=displayName,mail,userPrincipalName', { headers: { Authorization: 'Bearer ' + fitxa.access } })).json();
    fitxa.nom = jo.displayName || ''; fitxa.correu = jo.mail || jo.userPrincipalName || '';
  } catch { /* res */ }
  await desaSecret('microsoft', fitxa);
  return compte();
}

async function token() {
  if (!fitxa?.refresh) throw new Error(T_('Cal iniciar la sessió amb Microsoft (Opcions → Correu).'));
  if (fitxa.access && Date.now() < fitxa.exp - 90e3) return fitxa.access;
  const r = await post({ client_id: CLIENT_ID, grant_type: 'refresh_token', refresh_token: fitxa.refresh, scope: SCOPES });
  if (!r.json.access_token) {
    if (/invalid_grant|interaction_required/i.test(r.json.error || '')) { await tancaSessio(); throw new Error(T_('La sessió de Microsoft ha caducat. Torna-la a iniciar a Opcions → Correu.')); }
    throw new Error(r.json.error_description || r.json.error || 'HTTP ' + r.status);
  }
  fitxa.access = r.json.access_token; fitxa.exp = Date.now() + (r.json.expires_in || 3600) * 1000;
  if (r.json.refresh_token) fitxa.refresh = r.json.refresh_token;
  await desaSecret('microsoft', fitxa);
  return fitxa.access;
}

export async function tancaSessio() {
  fitxa = null; await desaSecret('microsoft', null);
  try { await ESC?.esborraSessio?.(); } catch { /* res */ }
}

const adreces = (s) => String(s || '').split(/[,;\s]+/).filter((x) => /@/.test(x)).map((address) => ({ emailAddress: { address } }));
/** Envia un correu des del compte connectat (es desa a Elements enviats). */
export async function envia({ a, cc, bcc, assumpte, text, adjunts = [] }) {
  const message = {
    subject: assumpte, body: { contentType: 'Text', content: text },
    toRecipients: adreces(a), ccRecipients: adreces(cc), bccRecipients: adreces(bcc),
    attachments: adjunts.map((f) => ({ '@odata.type': '#microsoft.graph.fileAttachment', name: f.nom, contentType: f.tipus || 'application/pdf', contentBytes: b64(f.dades) })),
  };
  const r = await fetch('https://graph.microsoft.com/v1.0/me/sendMail', {
    method: 'POST', headers: { Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json' }, body: JSON.stringify({ message, saveToSentItems: true }),
  });
  if (!r.ok) { let m = 'HTTP ' + r.status; try { m = (await r.json()).error?.message || m; } catch { /* res */ } throw new Error(m); }
  return true;
}
