// Xoriguer Futbol · fa les guies en PDF a guies/ a partir de les plantilles d'aquesta carpeta.
//   node eines/guies/fes.mjs [entrenador|junta|pont] [ca|es|fr|en] [--pagines <carpeta>]
// Plantilles: <guia>.<idioma>.html, amb les captures a captures/@L@/ (les fa captures.mjs <idioma>).
// Sortida: guies/Guia-Entrenador.pdf, guies/Guia-Junta.pdf (català) i guies/Guia-Junta-es.pdf, -fr, -en...
// Amb --pagines desa també una imatge de cada pàgina per revisar-les.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ARREL = path.resolve(AQUI, '../..');
const req = createRequire(path.resolve(ARREL, '../Xoriguer-Eines/proves-apps/package.json'));
const { chromium } = req('playwright-core');

const args = process.argv.slice(2);
const ip = args.indexOf('--pagines');
const PAGINES = ip >= 0 ? args.splice(ip, 2)[1] : '';
const GUIES = args.filter(a => ['entrenador', 'junta', 'pont'].includes(a));
const IDIOMES = args.filter(a => ['ca', 'es', 'fr', 'en'].includes(a));
const NOMS = { entrenador: 'Guia-Entrenador', junta: 'Guia-Junta', pont: 'Guia-Pont' };

function navegador() {
  const llocs = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'];
  for (const base of ['C:/Program Files (x86)/Microsoft/EdgeCore', 'C:/Program Files/Google/Chrome/Application']) {
    if (!fs.existsSync(base)) continue;
    for (const v of fs.readdirSync(base).sort().reverse()) llocs.push(path.join(base, v, 'msedge.exe'), path.join(base, 'chrome.exe'));
  }
  return llocs.find(x => fs.existsSync(x));
}

const nav = await chromium.launch({ executablePath: navegador(), headless: true });
const p = await nav.newPage({ viewport: { width: 794, height: 1123 } });
fs.mkdirSync(path.join(ARREL, 'guies'), { recursive: true });
let fets = 0, mal = 0;
for (const g of GUIES.length ? GUIES : ['entrenador', 'junta', 'pont']) {
  for (const l of IDIOMES.length ? IDIOMES : ['ca', 'es', 'fr', 'en']) {
    const plantilla = path.join(AQUI, `${g}.${l}.html`);
    if (!fs.existsSync(plantilla)) { console.log(`  falta ${g}.${l}.html`); continue; }
    if (!fs.existsSync(path.join(AQUI, 'captures', l))) { console.log(`  falten les captures (${l}): node eines/guies/captures.mjs ${l}`); mal++; continue; }
    const tmp = path.join(AQUI, `_${g}.${l}.html`);
    fs.writeFileSync(tmp, fs.readFileSync(plantilla, 'utf8').replaceAll('@L@', l));
    try {
      await p.goto(pathToFileURL(tmp).href);
      await p.waitForLoadState('networkidle');
      await p.evaluate(() => document.fonts.ready);
      // cap imatge trencada ni cap pàgina que vessi
      const prob = await p.evaluate(() => {
        const r = [];
        document.querySelectorAll('img').forEach(i => { if (!i.naturalWidth) r.push('imatge: ' + i.getAttribute('src')); });
        document.querySelectorAll('section.pag').forEach((s, n) => {
          const peu = s.querySelector('.peu');
          const lim = peu ? peu.getBoundingClientRect().top : s.getBoundingClientRect().bottom;
          for (const e of s.children) if (e !== peu && e.getBoundingClientRect().bottom > lim + 1) { r.push(`pàgina ${n + 1}: el contingut vessa`); break; }
        });
        return r;
      });
      const sortida = path.join(ARREL, 'guies', NOMS[g] + (l === 'ca' ? '' : '-' + l) + '.pdf');
      await p.pdf({ path: sortida, format: 'A4', printBackground: true, preferCSSPageSize: true });
      if (PAGINES) {
        fs.mkdirSync(PAGINES, { recursive: true });
        const n = await p.locator('section.pag').count();
        for (let i = 0; i < n; i++) await p.locator('section.pag').nth(i).screenshot({ path: path.join(PAGINES, `${g}-${l}-${i + 1}.png`) });
      }
      console.log(`${prob.length ? 'COMPTE' : 'ok    '} ${path.relative(ARREL, sortida)}${prob.length ? ' · ' + prob.join(' · ') : ''}`);
      if (prob.length) mal++; else fets++;
    } finally { fs.rmSync(tmp, { force: true }); }
  }
}
await nav.close();
console.log(`${fets} guies fetes${mal ? ', ' + mal + ' amb problemes' : ''}`);
process.exit(mal ? 1 : 0);
