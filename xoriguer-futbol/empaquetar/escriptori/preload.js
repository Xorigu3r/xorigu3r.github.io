// Xoriguer Futbol · pont mínim amb l'app de Windows: només per crear el servidor del club al compte de Cloudflare
// (la API de Cloudflare no es pot cridar des d'una pàgina). El token no es guarda enlloc.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('XEscriptori', {
  cf: (metode, ruta, cos, token) => ipcRenderer.invoke('cf', metode, ruta, cos, token),
  // el calendari de la FCF (dades públiques de competició)
  fcf: ruta => ipcRenderer.invoke('fcf', ruta),
});
