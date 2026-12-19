// Xoriguer FIT · app de Windows (Electron). Porta l'app dins (www/): funciona sense connexió
// i les sortides no surten de l'ordinador. Es serveix amb el protocol app:// (fetch dels colls, localStorage fix).
const { app, BrowserWindow, Menu, shell, protocol, net, session } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();

const WWW = path.join(__dirname, 'www');
const EXT = /\.(fit|gpx|tcx|pwx|kml|kmz|csv|txt|hrm|gz|zip)$/i;
let w, llest = false, pendents = [];

// Permisos del navegador: només els que fa servir l'app (cap: llegeix fitxers i dibuixa mapes i gràfics)
// i només per a les seves pàgines (app://fit/); la resta (càmera, micròfon, ubicació, notificacions...), denegats.
const PERMISOS = new Set([]);
const nostra = u => /^app:\/\/fit(\/|$)/.test(u || '');
function limitaPermisos(s) {
  s.setPermissionRequestHandler((wc, permis, ok, d) => ok(PERMISOS.has(permis) && nostra((d && d.requestingUrl) || (wc && wc.getURL()))));
  s.setPermissionCheckHandler((wc, permis, origen) => PERMISOS.has(permis) && nostra(origen));
}

const obreFora = url => { if (/^(https?:|mailto:|tel:)/i.test(url)) shell.openExternal(url); };   // res de file:, ms-*, search-ms:...

// fitxers de la línia d'ordres («Obre amb», doble clic a un .fit, arrossegar a la icona)
const fitxersDe = argv => argv.slice(1).filter(a => EXT.test(a) && fs.existsSync(a));
function obre(fitxers) {
  if (!llest) { pendents.push(...fitxers); return; }
  for (const f of fitxers) {
    const b64 = fs.readFileSync(f).toString('base64');
    w.webContents.executeJavaScript(`window.XFIT_obre(${JSON.stringify(path.basename(f))}, Uint8Array.from(atob(${JSON.stringify(b64)}), c => c.charCodeAt(0)))`).catch(() => {});
  }
}

function crea() {
  w = new BrowserWindow({
    width: 1280, height: 900, minWidth: 380, minHeight: 560,
    backgroundColor: '#1E2A3B', title: 'Xoriguer FIT',
    icon: path.join(__dirname, 'icona.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  Menu.setApplicationMenu(null);
  w.loadURL('app://fit/index.html');
  w.webContents.on('did-finish-load', () => { llest = true; const p = pendents; pendents = []; obre(p); });
  // enllaços externs -> navegador de Windows
  w.webContents.setWindowOpenHandler(({ url }) => { obreFora(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://fit/')) { e.preventDefault(); obreFora(url); } });
  w.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F12') w.webContents.toggleDevTools(); });
}

app.on('second-instance', (e, argv) => { if (w) { if (w.isMinimized()) w.restore(); w.focus(); obre(fitxersDe(argv)); } });
app.whenReady().then(() => {
  protocol.handle('app', req => {
    const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '') || 'index.html';
    const f = path.normalize(path.join(WWW, rel));
    if (!f.startsWith(WWW + path.sep)) return new Response('', { status: 403 });   // amb el separador: «www2\...» també començava per WWW
    return net.fetch(pathToFileURL(f).toString());
  });
  limitaPermisos(session.defaultSession);
  pendents.push(...fitxersDe(process.argv));
  crea();
});
app.on('window-all-closed', () => app.quit());
