// Xoriguer · versions noves per als programes d'escriptori fets amb Electron (Windows i Linux).
// Original: Xoriguer-Eines/comu/xoriguer-actualitza-escriptori.js (còpia idèntica a empaquetar/escriptori/ de cada app).
//
// Ús a main.js:   require('./xoriguer-actualitza-escriptori')({ app: 'decora', nom: 'Decora' });
//
// - En obrir el programa (com a molt un cop cada 20 h) mira https://xoriguer.dev/versions/<app>/versio.json i,
//   si «versio» és més nova que la del programa (package.json), pregunta si es vol actualitzar.
//   Si el versio.json porta «millores» ({ ca, es, fr, en }: text o llista de frases), surten sota «Què hi ha de nou».
// - «Actualitza ara» (versió del 01/12/2026): ho fa el programa sol, sense passar pel navegador:
//     Windows: baixa l'instal·lador (url), en comprova el sha256, l'executa en silenci (/S --force-run) i es tanca;
//              l'instal·lador posa la versió nova per sobre (no es perd res) i la torna a obrir.
//     Linux AppImage: baixa la nova (linux), en comprova el sha256, substitueix el fitxer i es torna a obrir.
//     Linux .deb: cal permís d'administrador; obre la baixada del .deb (deb).
//   Si alguna cosa falla, ho diu i ofereix la baixada al navegador.
// - El botó «Busca actualitzacions» de l'app crida window.xoriguerEscriptori.busca(idioma) (xoriguer-actualitza-preload.js).
// - Proves: XORIGUER_VERSIO_PROVA=1.0.0 fa veure que el programa és d'aquesta versió; XORIGUER_NO_INSTAL=1 baixa i comprova però no instal·la.
const { app, dialog, net, shell, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const TXT = {
  ca: { titol: 'Hi ha una versió nova', text: 'Hi ha la versió {v} de {n} (tu tens la {a}).', det: "S'instal·la per sobre: no es perd res. El programa es tancarà i es tornarà a obrir sol.", baixa: 'Actualitza ara', tard: 'Més tard',
        darrera: 'Ja tens la darrera versió ({a}).', error: "No s'ha pogut comprovar. Tens connexió a Internet?", ok: "D'acord", nou: "Què hi ha de nou",
        baixant: 'Baixant la versió {v}…', instal: 'Instal·lant la versió {v}… El programa es tornarà a obrir sol.', falla: "No s'ha pogut actualitzar ({e}).", web: 'Baixa-la amb el navegador', deb: "Amb el paquet .deb cal permís d'administrador: baixa el .deb nou i obre'l per instal·lar-lo." },
  es: { titol: 'Hay una versión nueva', text: 'Hay la versión {v} de {n} (tú tienes la {a}).', det: 'Se instala encima: no se pierde nada. El programa se cerrará y se volverá a abrir solo.', baixa: 'Actualizar ahora', tard: 'Más tarde',
        darrera: 'Ya tienes la última versión ({a}).', error: 'No se ha podido comprobar. ¿Tienes conexión a Internet?', ok: 'Aceptar', nou: "Novedades",
        baixant: 'Descargando la versión {v}…', instal: 'Instalando la versión {v}… El programa se volverá a abrir solo.', falla: 'No se ha podido actualizar ({e}).', web: 'Descargarla con el navegador', deb: 'Con el paquete .deb hace falta permiso de administrador: descarga el .deb nuevo y ábrelo para instalarlo.' },
  fr: { titol: 'Une nouvelle version est disponible', text: 'La version {v} de {n} est disponible (vous avez la {a}).', det: "Elle s'installe par-dessus : rien n'est perdu. Le programme se fermera et se rouvrira tout seul.", baixa: 'Mettre à jour', tard: 'Plus tard',
        darrera: 'Vous avez déjà la dernière version ({a}).', error: 'Impossible de vérifier. Êtes-vous connecté à Internet ?', ok: 'OK', nou: "Nouveautés",
        baixant: 'Téléchargement de la version {v}…', instal: 'Installation de la version {v}… Le programme se rouvrira tout seul.', falla: 'Impossible de mettre à jour ({e}).', web: 'La télécharger avec le navigateur', deb: "Le paquet .deb demande les droits d'administrateur : téléchargez le nouveau .deb et ouvrez-le pour l'installer." },
  en: { titol: 'A new version is available', text: 'Version {v} of {n} is available (you have {a}).', det: 'It installs over the current one: nothing is lost. The program will close and reopen by itself.', baixa: 'Update now', tard: 'Later',
        darrera: 'You already have the latest version ({a}).', error: "Couldn't check. Are you connected to the Internet?", ok: 'OK', nou: "What's new",
        baixant: 'Downloading version {v}…', instal: 'Installing version {v}… The program will reopen by itself.', falla: "Couldn't update ({e}).", web: 'Download it with the browser', deb: 'The .deb package needs administrator rights: download the new .deb and open it to install it.' },
};

function mesNova(a, b) {
  const p = (v) => String(v).replace(/^v/i, '').split(/[.\s-]/).map((x) => parseInt(x, 10) || 0);
  const x = p(a), y = p(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}

module.exports = function actualitzacions({ app: id, nom }) {
  const versio = () => process.env.XORIGUER_VERSIO_PROVA || app.getVersion();
  const estat = () => path.join(app.getPath('userData'), 'xoriguer-actualitza.json');
  const llegeix = () => { try { return JSON.parse(fs.readFileSync(estat(), 'utf8')); } catch { return {}; } };
  const desa = (e) => { try { fs.writeFileSync(estat(), JSON.stringify(e)); } catch { /* res */ } };
  const textos = () => { const l = String(llegeix().idioma || app.getLocale() || 'ca').slice(0, 2).toLowerCase(); return TXT[l] || TXT.en; };
  const posaIdioma = (l) => { if (!l) return; const e = llegeix(); if (e.idioma !== l) { e.idioma = String(l); desa(e); } };
  // les millores de la versió nova en l'idioma del programa (si no n'hi ha, en català), com a text pla
  const millores = (j) => {
    const m = j && j.millores;
    if (!m || typeof m !== 'object') return '';
    const l = String(llegeix().idioma || app.getLocale() || 'ca').slice(0, 2).toLowerCase();
    let v = m[l] || m.ca;
    if (Array.isArray(v)) v = v.filter((x) => typeof x === 'string' && x.trim()).map((x) => '• ' + x.trim()).join('\n');
    return typeof v === 'string' ? v.trim().slice(0, 1500) : '';
  };
  const f = (s, o) => s.replace('{v}', o.v || '').replace('{n}', nom).replace('{a}', versio()).replace('{e}', o.e || '');
  const finestra = () => BrowserWindow.getAllWindows().find((w) => !w.__xa) || null;
  let enCurs = false;

  // finestreta amb la barra de progrés (i la barra de la icona a la barra de tasques)
  function progres(text) {
    const w = new BrowserWindow({ width: 420, height: 130, resizable: false, minimizable: false, maximizable: false, frame: false, parent: finestra() || undefined, modal: !!finestra(),
      backgroundColor: '#27354A', show: false, webPreferences: { contextIsolation: true } });
    w.__xa = true;
    const html = `<html><body style="margin:0;font:15px system-ui,sans-serif;background:#27354A;color:#F6EFE2;display:flex;flex-direction:column;justify-content:center;height:100vh;padding:0 22px;box-sizing:border-box">
      <div id="t" style="margin-bottom:12px">${text.replace(/</g, '&lt;')}</div><div style="background:#1E2A3B;border-radius:8px;height:12px;overflow:hidden"><div id="b" style="height:100%;width:0;background:linear-gradient(90deg,#FFA82E,#F2650F)"></div></div><div id="p" style="margin-top:8px;font-size:13px;color:#B9B2A5">0 %</div></body></html>`;
    w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    w.once('ready-to-show', () => w.show());
    return {
      posa(fr, txt) {
        const pc = Math.round(fr * 100);
        if (!w.isDestroyed()) w.webContents.executeJavaScript(`document.getElementById('b').style.width='${pc}%';document.getElementById('p').textContent='${pc} %';${txt ? `document.getElementById('t').textContent=${JSON.stringify(txt)};` : ''}`).catch(() => {});
        const m = finestra(); if (m) m.setProgressBar(fr >= 1 ? -1 : fr);
      },
      tanca() { if (!w.isDestroyed()) w.close(); const m = finestra(); if (m) m.setProgressBar(-1); },
    };
  }
  async function baixa(url, sha, dest, pr) {
    const r = await net.fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const total = +r.headers.get('content-length') || 0, h = crypto.createHash('sha256'), out = fs.createWriteStream(dest);
    const rd = r.body.getReader(); let n = 0;
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      h.update(value); n += value.length;
      if (!out.write(Buffer.from(value))) await new Promise((ok) => out.once('drain', ok));
      if (total) pr.posa(Math.min(0.99, n / total));
    }
    await new Promise((ok, ko) => out.end((e) => (e ? ko(e) : ok())));
    if (sha && h.digest('hex').toLowerCase() !== String(sha).toLowerCase()) { try { fs.unlinkSync(dest); } catch { /* res */ } throw new Error('sha256'); }
  }
  async function actualitza(j) {
    if (enCurs) return; enCurs = true;
    const t = textos(), linux = process.platform === 'linux', appimg = process.env.APPIMAGE;
    if (linux && !appimg) {
      enCurs = false;
      const r = await dialog.showMessageBox(finestra(), { type: 'info', title: nom, message: t.deb, buttons: [t.web, t.tard], defaultId: 0, cancelId: 1, noLink: true });
      if (r.response === 0) shell.openExternal(j.deb || j.url);
      return;
    }
    const url = linux ? j.linux : j.url, sha = linux ? j.linux_sha256 : j.sha256;
    const dest = linux ? appimg + '.nou' : path.join(os.tmpdir(), `${id}-${j.versio}-instalador.exe`);
    const pr = progres(f(t.baixant, { v: j.versio }));
    try {
      await baixa(url, sha, dest, pr);
      pr.posa(1, f(t.instal, { v: j.versio }));
      if (process.env.XORIGUER_NO_INSTAL) { console.log('XORIGUER_NO_INSTAL: baixat i comprovat', dest); setTimeout(() => pr.tanca(), 1500); enCurs = false; return; }
      if (linux) {
        fs.chmodSync(dest, 0o755);
        fs.renameSync(dest, appimg);
        spawn(appimg, [], { detached: true, stdio: 'ignore' }).unref();
      } else {
        // instal·lació en silenci per sobre de l'actual; --force-run torna a obrir el programa en acabar
        spawn(dest, ['/S', '--force-run'], { detached: true, stdio: 'ignore' }).unref();
      }
      setTimeout(() => app.quit(), 600);
    } catch (e) {
      pr.tanca(); enCurs = false;
      const r = await dialog.showMessageBox(finestra(), { type: 'warning', title: nom, message: f(t.falla, { e: e.message || String(e) }), buttons: [t.web, t.ok], defaultId: 0, cancelId: 1, noLink: true });
      if (r.response === 0) shell.openExternal(url);
    }
  }

  async function comprova(manual) {
    const e = llegeix();
    if (!manual && Date.now() - (e.ultima || 0) < 20 * 3600e3) return;
    e.ultima = Date.now(); desa(e);
    const t = textos();
    let j;
    try {
      // xoriguer.dev, i si no respon (bloqueig de LaLiga), el mirall de GitHub
      let r;
      try { r = await net.fetch(`https://xoriguer.dev/versions/${id}/versio.json?t=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) throw new Error(); }
      catch { r = await net.fetch(`https://xorigu3r.github.io/versions/${id}/versio.json?t=${Date.now()}`, { cache: 'no-store' }); }
      j = await r.json();
    } catch {
      if (manual) dialog.showMessageBox(finestra(), { type: 'warning', title: nom, message: t.error, buttons: [t.ok] });
      return;
    }
    const nova = j && j.versio && j.url && mesNova(j.versio, versio());
    if (!nova) {
      if (manual) dialog.showMessageBox(finestra(), { type: 'info', title: nom, message: f(t.darrera, {}), buttons: [t.ok] });
      return;
    }
    if (!manual && e.tancada === j.versio) return;
    const r = await dialog.showMessageBox(finestra(), {
      type: 'info', title: nom, message: t.titol, detail: f(t.text, { v: j.versio }) + (millores(j) ? '\n\n' + t.nou + ':\n' + millores(j) : '') + '\n\n' + t.det,
      buttons: [t.baixa, t.tard], defaultId: 0, cancelId: 1, noLink: true,
    });
    if (r.response === 0) await actualitza(j);
    else if (!manual) { e.tancada = j.versio; desa(e); }
  }

  ipcMain.handle('xoriguer-actualitza', (ev, l) => { posaIdioma(l); return comprova(true).catch(() => {}); });
  ipcMain.on('xoriguer-idioma', (ev, l) => posaIdioma(l));
  app.whenReady().then(() => setTimeout(() => comprova(false).catch(() => {}), 5000));
};
