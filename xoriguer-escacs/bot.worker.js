// El bot pensa en un fil a part perquè el tauler no s'encalli.
import { Partida } from './partida.js';
import { tria } from './bot.js';
self.onmessage = (e) => {
  const { n, joc, variant, ids, ini, nivell, ms } = e.data;
  try { self.postMessage({ n, r: tria(new Partida(joc, variant, ids, ini), nivell, ms) }); } catch (x) { self.postMessage({ n, error: String(x) }); }
};
