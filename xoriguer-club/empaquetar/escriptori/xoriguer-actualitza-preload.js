// Xoriguer · pont per al botó «Busca actualitzacions» de la pestanya «Quant a» (programes de Windows dels jocs).
// Original: Xoriguer-Eines/comu/xoriguer-actualitza-preload.js. Ho fa xoriguer-actualitza-escriptori.js.
// La pàgina passa el seu idioma perquè els avisos surtin en l'idioma triat al joc.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('xoriguerEscriptori', {
  busca: (idioma) => ipcRenderer.invoke('xoriguer-actualitza', idioma),
  idioma: (idioma) => ipcRenderer.send('xoriguer-idioma', idioma),
});
