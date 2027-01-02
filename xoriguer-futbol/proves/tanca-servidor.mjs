// Tanca el «wrangler dev» d'una prova i tots els seus fills (node, workerd), esperant que acabi.
// A Windows, «taskkill /T» sobre el pid de l'intèrpret no arriba sempre als fills de npx: es busquen també
// pel nom de la carpeta temporal de la prova (és única), i es tanca cada arbre.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
export function tancaServidor(W, DIR) {
  try {
    if (process.platform !== 'win32') { W.kill(); return; }
    const nom = path.basename(DIR).replace(/[^\w-]/g, '');
    const r = spawnSync('powershell', ['-NoProfile', '-Command',
      `(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*${nom}*' -and $_.ProcessId -ne $PID }).ProcessId`], { encoding: 'utf8' });
    const pids = new Set([String(W.pid), ...String(r.stdout || '').split(/\s+/).filter(x => /^\d+$/.test(x))]);
    for (const p of pids) spawnSync('taskkill', ['/pid', p, '/T', '/F'], { stdio: 'ignore' });
  } catch (e) { /* res */ }
}
