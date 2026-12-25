// Xoriguer Futbol · app de Windows (Electron). Porta l'app dins (www/): funciona sense connexió
// i les dades de l'equip (noms i telèfons de famílies) no surten de l'ordinador (només xifrades, si es fa servir el club sincronitzat). Es serveix amb app:// (localStorage fix).
const { app, BrowserWindow, Menu, shell, protocol, net, ipcMain, session } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();

const WWW = path.join(__dirname, 'www');
let w;

// Permisos del navegador: només els que fa servir l'app (copiar, avisos, càmera per a les fotos i pantalla sempre encesa)
// i només per a les seves pàgines (app://futbol/); la resta (càmera, micròfon, ubicació, notificacions...), denegats.
const PERMISOS = new Set(['clipboard-sanitized-write', 'notifications', 'media', 'screen-wake-lock']);
const nostra = u => /^app:\/\/futbol(\/|$)/.test(u || '');
function limitaPermisos(s) {
  s.setPermissionRequestHandler((wc, permis, ok, d) => ok(PERMISOS.has(permis) && nostra((d && d.requestingUrl) || (wc && wc.getURL()))));
  s.setPermissionCheckHandler((wc, permis, origen) => PERMISOS.has(permis) && nostra(origen));
}

function crea() {
  w = new BrowserWindow({
    width: 1280, height: 860, minWidth: 380, minHeight: 560,
    backgroundColor: '#1E2A3B', title: 'Xoriguer Futbol',
    icon: path.join(__dirname, 'icona.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, preload: path.join(__dirname, 'preload.js') },
  });
  Menu.setApplicationMenu(null);
  w.loadURL('app://futbol/index.html');
  // enllaços externs -> navegador de Windows
  // només https, correu i telèfon (un file:, ms-* o search-ms: podria executar coses a Windows)
  const obreFora = url => { if (/^(https:\/\/|mailto:|tel:)/i.test(url)) shell.openExternal(url); };
  w.webContents.setWindowOpenHandler(({ url }) => { obreFora(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://futbol/')) { e.preventDefault(); obreFora(url); } });
  w.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F12') w.webContents.toggleDevTools();
    if (i.key === 'F11') w.setFullScreen(!w.isFullScreen());
  });
}

// crear el servidor del club: només api.cloudflare.com i només les rutes del compte
ipcMain.handle('cf', async (e, metode, ruta, cos, token) => {
  if (!['GET', 'POST', 'PUT'].includes(metode) || typeof ruta !== 'string' || !/^\/accounts(\/|\?|$)/.test(ruta) || typeof token !== 'string') {
    return { success: false, errors: [{ message: 'ruta' }] };
  }
  try {
    const r = await net.fetch('https://api.cloudflare.com/client/v4' + ruta, {
      method: metode, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: cos ? JSON.stringify(cos) : undefined,
    });
    return await r.json();
  } catch (err) { return { success: false, errors: [{ message: String(err && err.message) }] }; }
});

// el club, els equips i el calendari de la FCF: només les dades públiques de fcf.cat
// la pàgina d'un equip a fcf.cat porta les dades dins del HTML (Next.js): jugadors, cos tècnic, equipacions, horaris i partits
function dadesPaginaEquip(html) {
  let f = '';
  const re = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g;
  let m;
  while ((m = re.exec(String(html || '')))) { try { f += JSON.parse('"' + m[1] + '"'); } catch (e) { /* tros trencat */ } }
  for (let i = f.indexOf('"initialData":{'); i >= 0; i = f.indexOf('"initialData":{', i + 1)) {
    const ini = i + 14;
    let d = 0, str = false, j = ini;
    for (; j < f.length; j++) {
      const c = f[j];
      if (str) { if (c === '\\') j++; else if (c === '"') str = false; }
      else if (c === '"') str = true;
      else if (c === '{') d++;
      else if (c === '}' && !--d) { j++; break; }
    }
    try {
      const o = JSON.parse(f.slice(ini, j));
      if (o && (o.players || o.staff)) return { info: o.info || null, players: o.players || [], staff: o.staff || [], kits: o.kits || [], campos: o.campos || null, matches: o.matches || [] };
    } catch (e) { /* el següent */ }
  }
  return null;
}
ipcMain.handle('fcf', async (e, ruta) => {
  if (typeof ruta === 'string' && /^\/ca\/clubs\/[a-z0-9-]{1,80}\/categories\/[a-z0-9-]{1,80}$/.test(ruta)) {
    const r = await net.fetch('https://www.fcf.cat' + ruta, { headers: { Accept: 'text/html' } });
    // la FCF té una protecció contra robots: si respon amb el repte (202), no s'insisteix
    if (!r.ok || r.status === 202) throw new Error(r.status === 202 ? 'fcf-bloqueig' : 'fcf-' + r.status);
    const d = dadesPaginaEquip(await r.text());
    if (!d) throw new Error('fcf-bloqueig');
    return d;
  }
  if (typeof ruta !== 'string' || !/^\/api\/competition\/(temporadas|disciplines|competicions|grupos|equipos|partidos|classificacio|goleadores)(\?[A-Za-z]+=[0-9]+(&[A-Za-z]+=[0-9]+)*)?$|^\/api\/clubs\/(search\?q=[A-Za-z0-9%._~-]{2,90}|[0-9]{1,8})$/.test(ruta)) throw new Error('ruta');
  const r = await net.fetch('https://www.fcf.cat' + ruta, { headers: { Accept: 'application/json' } });
  if (!r.ok || r.status === 202) throw new Error(r.status === 202 ? 'fcf-bloqueig' : 'fcf-' + r.status);
  try { return await r.json(); } catch (e) { throw new Error('fcf-bloqueig'); }
});

app.on('second-instance', () => { if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
app.whenReady().then(() => {
  protocol.handle('app', req => {
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '') || 'index.html';
    const f = path.normalize(path.join(WWW, rel));
    if (!f.startsWith(WWW + path.sep)) return new Response('', { status: 403 });   // amb el separador: «www2\...» també començava per WWW
    return net.fetch(pathToFileURL(f).toString());
  });
  limitaPermisos(session.defaultSession);
  crea();
});
app.on('window-all-closed', () => app.quit());
