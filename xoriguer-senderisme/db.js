/* Xoriguer Senderisme — base de dades local (IndexedDB). Tot queda al mòbil fins que no publiques res.
 *   rutes: les teves rutes (gravades, planificades, importades i les que has desat)
 *   fotos: fotos dels punts d'interès (Blob reduït, sense dades de la ubicació)
 *   cau:   coses baixades d'Internet que es poden tornar a fer servir sense connexió (senders d'OSM, temps…) */
'use strict';
(function (g) {
  let dbP = null;
  function obre() {
    if (dbP) return dbP;
    dbP = new Promise((ok, ko) => {
      const r = indexedDB.open('xoriguer-senderisme', 1);
      r.onupgradeneeded = () => {
        const db = r.result;
        for (const m of ['rutes', 'fotos', 'cau']) if (!db.objectStoreNames.contains(m)) db.createObjectStore(m, { keyPath: 'id' });
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
    return dbP;
  }
  const prom = (req) => new Promise((ok, ko) => { req.onsuccess = () => ok(req.result); req.onerror = () => ko(req.error); });
  async function tx(m, mode, fes) {
    const db = await obre();
    const t = db.transaction([m], mode);
    const r = await fes(t.objectStore(m));
    await new Promise((ok, ko) => { t.oncomplete = ok; t.onerror = () => ko(t.error); t.onabort = () => ko(t.error); });
    return r;
  }
  g.DB = {
    llista: (m) => tx(m, 'readonly', (s) => prom(s.getAll())),
    agafa: (m, id) => tx(m, 'readonly', (s) => prom(s.get(id))),
    posa: (m, o) => tx(m, 'readwrite', (s) => { s.put(o); }),
    treu: (m, id) => tx(m, 'readwrite', (s) => { s.delete(id); }),
    buida: (m) => tx(m, 'readwrite', (s) => { s.clear(); }),
  };
})(typeof window !== 'undefined' ? window : globalThis);
