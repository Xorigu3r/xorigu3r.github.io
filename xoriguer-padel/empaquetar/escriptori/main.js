// Xoriguer Pàdel · app de Windows (Electron). Porta l'app dins (www/): funciona sense connexió
// i les dades (jugadors, tornejos, fotos) no surten de l'ordinador. F11: pantalla completa per al marcador en una tele. Es serveix amb app:// (localStorage fix).
const { app, BrowserWindow, Menu, shell, protocol, net, session } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();

const WWW = path.join(__dirname, 'www');
let w;

// Permisos del navegador: només els que fa servir l'app (copiar, pantalla completa del marcador i pantalla sempre encesa)
// i només per a les seves pàgines (app://padel/); la resta (càmera, micròfon, ubicació, notificacions...), denegats.
const PERMISOS = new Set(['clipboard-sanitized-write', 'fullscreen', 'screen-wake-lock']);
const nostra = u => /^app:\/\/padel(\/|$)/.test(u || '');
function limitaPermisos(s) {
  s.setPermissionRequestHandler((wc, permis, ok, d) => ok(PERMISOS.has(permis) && nostra((d && d.requestingUrl) || (wc && wc.getURL()))));
  s.setPermissionCheckHandler((wc, permis, origen) => PERMISOS.has(permis) && nostra(origen));
}

function crea() {
  w = new BrowserWindow({
    width: 1280, height: 860, minWidth: 380, minHeight: 560,
    backgroundColor: '#1E2A3B', title: 'Xoriguer Pàdel',
    icon: path.join(__dirname, 'icona.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  Menu.setApplicationMenu(null);
  w.loadURL('app://padel/index.html');
  // enllaços externs -> navegador de Windows
  // només http(s), tel: i mailto: (un enllaç d'una còpia o d'un torneig importat no pot obrir cap altre protocol)
  const obre = url => { if (/^(https?:|tel:|mailto:)/i.test(url)) shell.openExternal(url); };
  w.webContents.setWindowOpenHandler(({ url }) => { obre(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app:')) { e.preventDefault(); obre(url); } });
  w.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F12') w.webContents.toggleDevTools();
    if (i.key === 'F11') w.setFullScreen(!w.isFullScreen());
  });
}

app.on('second-instance', () => { if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
app.whenReady().then(() => {
  protocol.handle('app', req => {
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '') || 'index.html';
    const f = path.normalize(path.join(WWW, rel));
    // dins de www\ (amb el separador: «www2\...» o «www.bak\...» també començaven per WWW)
    if (!f.startsWith(WWW + path.sep)) return new Response('', { status: 403 });
    return net.fetch(pathToFileURL(f).toString());
  });
  limitaPermisos(session.defaultSession);
  crea();
});
app.on('window-all-closed', () => app.quit());
