// Xoriguer Club · app de Windows (Electron). Porta l'app dins (www/): funciona sense connexió i les dades dels socis
// no surten de l'ordinador. Es serveix amb app:// (origen fix: el localStorage no es perd i crypto.subtle funciona).
// Versions noves: xoriguer-actualitza-escriptori.js mira xoriguer.dev/versions/club/versio.json en obrir-se i s'instal·la sola.
const { app, BrowserWindow, Menu, shell, protocol, net, ipcMain, session } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
// els avisos del club (Notification, mentre l'app és oberta) surten amb el nom i la icona de l'app a Windows
if (process.platform === 'win32') app.setAppUserModelId('cat.xoriguer.club');

const WWW = path.join(__dirname, 'www');
let w;

// Permisos del navegador: només els que fa servir l'app (copiar, avisos del club i ubicació)
// i només per a les seves pàgines (app://club/); la resta (càmera, micròfon, ubicació, notificacions...), denegats.
const PERMISOS = new Set(['clipboard-sanitized-write', 'notifications', 'geolocation']);
const nostra = u => /^app:\/\/club(\/|$)/.test(u || '');
function limitaPermisos(s) {
  s.setPermissionRequestHandler((wc, permis, ok, d) => ok(PERMISOS.has(permis) && nostra((d && d.requestingUrl) || (wc && wc.getURL()))));
  s.setPermissionCheckHandler((wc, permis, origen) => PERMISOS.has(permis) && nostra(origen));
}

function crea() {
  w = new BrowserWindow({
    width: 1280, height: 860, minWidth: 380, minHeight: 560,
    backgroundColor: '#1E2A3B', title: 'Xoriguer Club',
    icon: path.join(__dirname, 'icona.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, preload: path.join(__dirname, 'preload.js') },
  });
  Menu.setApplicationMenu(null);
  w.loadURL('app://club/index.html');
  // enllaços externs (mapes, web del club, tel:) -> el programa de Windows que toqui
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^(https?|mailto|tel):/i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://club/')) { e.preventDefault(); if (/^(https?|mailto|tel):/i.test(url)) shell.openExternal(url); } });
  w.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    // les eines de desenvolupament, només mentre es prova (no a l'app instal·lada)
    if (i.key === 'F12' && !app.isPackaged) w.webContents.toggleDevTools();
    if (i.key === 'F11') w.setFullScreen(!w.isFullScreen());
  });
}

// crear el servidor del club: només api.cloudflare.com, només les rutes del compte i només des de l'app (app://club/).
// La ruta: trossos de lletres, xifres, «-» i «_» (res de «..», «%2e», «\\» ni altres hosts) i una consulta simple.
const RUTA_CF = /^\/accounts(\/[A-Za-z0-9_-]+)*(\?[A-Za-z0-9_=&-]*)?$/;
ipcMain.handle('cf', async (e, metode, ruta, cos, token) => {
  const origen = e && e.senderFrame && typeof e.senderFrame.url === 'string' ? e.senderFrame.url : '';
  if (!origen.startsWith('app://club/') || !['GET', 'POST', 'PUT'].includes(metode) || typeof ruta !== 'string' || !RUTA_CF.test(ruta) || typeof token !== 'string') {
    return { success: false, errors: [{ message: 'ruta' }] };
  }
  try {
    const r = await net.fetch('https://api.cloudflare.com/client/v4' + ruta, {
      method: metode, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: cos ? JSON.stringify(cos) : undefined,
    });
    return await r.json();
  } catch (err) { return { success: false, errors: [{ message: String(err && err.message) }] }; }
});

require('./xoriguer-actualitza-escriptori')({ app: 'club', nom: 'Xoriguer Club' });
app.on('second-instance', () => { if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
app.whenReady().then(() => {
  protocol.handle('app', req => {
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '') || 'index.html';
    const f = path.normalize(path.join(WWW, rel));
    if (f !== WWW && !f.startsWith(WWW + path.sep)) return new Response('', { status: 403 });
    return net.fetch(pathToFileURL(f).toString());
  });
  limitaPermisos(session.defaultSession);
  crea();
});
app.on('window-all-closed', () => app.quit());
