// Xoriguer Club · pont amb l'app de Windows: el botó «Busca actualitzacions» (com xoriguer-actualitza-preload.js de comu)
// i crear el servidor del club al compte de Cloudflare del club (la API de Cloudflare no es pot cridar des d'una pàgina).
// El token de Cloudflare no es guarda enlloc.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('xoriguerEscriptori', {
  busca: (idioma) => ipcRenderer.invoke('xoriguer-actualitza', idioma),
  idioma: (idioma) => ipcRenderer.send('xoriguer-idioma', idioma),
});
contextBridge.exposeInMainWorld('XEscriptori', {
  cf: (metode, ruta, cos, token) => ipcRenderer.invoke('cf', metode, ruta, cos, token),
});
