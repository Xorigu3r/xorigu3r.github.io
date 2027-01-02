// Connexió amb el servidor de partides (servidor/): es reconnecta sola i torna al mateix seient amb la clau.
const local = location.protocol === 'http:' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const SERVIDOR = local ? 'http://localhost:8819' : 'https://jocs.xoriguer.dev';
export async function creaSala(o) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
  try { const r = await fetch(SERVIDOR + '/sala', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o), signal: c.signal }); if (!r.ok) throw new Error(String(r.status)); return await r.json(); } finally { clearTimeout(t); }
}
class Fil {
  constructor(cami, rep) { this.cami = cami; this.rep = rep; this.k = 0; this.viu = true; this.obre(); this.torna = () => { if (this.viu && document.visibilityState === 'visible' && (!this.w || this.w.readyState > 1)) { clearTimeout(this.tr); this.obre(); } }; addEventListener('online', this.torna); document.addEventListener('visibilitychange', this.torna); }
  obre() {
    const w = this.w = new WebSocket(SERVIDOR.replace('http', 'ws') + this.cami); let vist = Date.now();
    w.onopen = () => { this.obert = true; w.send(JSON.stringify(this.hola())); this.pols = setInterval(() => { if (Date.now() - vist > 45000) { w.close(); return; } if (w.readyState === 1) w.send('ping'); }, 15000); };
    w.onmessage = (e) => { vist = Date.now(); this.k = 0; if (e.data === 'pong') return; let d; try { d = JSON.parse(e.data); } catch { return; } this.rebut(d); };
    w.onclose = (e) => { clearInterval(this.pols); if (!this.viu || w !== this.w) return; if (e.code === 4001 || (e.code === 1000 && e.reason)) { this.tanca(); this.rep({ t: 'tancat', per: e.reason }); return; } this.rep({ t: 'caigut', intents: ++this.k, mai: !this.obert }); if (!this.viu) return; this.tr = setTimeout(() => this.viu && this.obre(), Math.min(15000, 600 * 2 ** this.k)); };
  }
  envia(o) { if (this.w?.readyState === 1) { this.w.send(JSON.stringify(o)); return true; } return false; }
  tanca() { this.viu = false; clearTimeout(this.tr); clearInterval(this.pols); removeEventListener('online', this.torna); document.removeEventListener('visibilitychange', this.torna); try { this.w.close(1000); } catch { /* ja tancat */ } }
}
/** Seient en una sala: `rep` rep { t: 'estat' | 'clau' | 'frase' | 'error' | 'caigut' | 'tancat' }. */
export class Seient extends Fil {
  constructor(codi, clau, nom, rep) { super('/sala/' + codi, rep); this.codi = codi; this.clau = clau; this.nom = nom; }
  hola() { return { t: 'hola', clau: this.clau || undefined, nom: this.nom }; }
  rebut(d) { if (d.t === 'clau') this.clau = d.clau; this.rep(d); }
}
export class Busca extends Fil {
  constructor(o, rep) { super('/rival', rep); this.o = o; }
  hola() { return { t: 'busca', ...this.o }; }
  rebut(d) { if (d.t === 'sala') this.tanca(); this.rep(d); }
}
