// Xoriguer Club · fa el manual d'usuari i la guia del pont en PDF (manual/) a partir de les plantilles d'aquesta carpeta.
//   node eines/manual/fes.mjs [manual|pont] [ca|es|fr|en] [--pagines <carpeta>]
// Plantilles: manual.<idioma>.html, amb les captures a captures/@L@/ (les fa captures.mjs <idioma>), i pont.<idioma>.html
// (la guia del pont contra bloquejos, sense captures).
// Els noms dels botons s'escriuen [[text en català]] (i els altres textos de l'app, {{text en català}}) i surten de js/idioma.js (diccionari F) en cada idioma, tal com a l'app.
// Sortida: manual/Manual-Xoriguer-Club.pdf (català) i manual/Manual-Xoriguer-Club-es.pdf, -fr, -en; manual/Guia-Pont.pdf, -es, -fr, -en.
// Avisa si falta una imatge, si un botó no és a l'app o no té traducció, o si una pàgina vessa.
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
const PAGINES = ip >= 0 ? path.resolve(args.splice(ip, 2)[1]) : '';
const IDIOMES = args.filter(a => ['ca', 'es', 'fr', 'en'].includes(a));
const DOCS = args.filter(a => ['manual', 'pont'].includes(a));
const NOMS = { manual: 'Manual-Xoriguer-Club', pont: 'Guia-Pont' };

const IDI = fs.readFileSync(path.join(ARREL, 'js', 'idioma.js'), 'utf8');
const i0 = IDI.indexOf('const F = {');
const F = new Function(IDI.slice(i0, IDI.indexOf('\n};', i0) + 3) + '; return F;')();
// els textos de l'app que no passen per F (el català és la clau): els de l'HTML i els T('...') de js/
const FONT = fs.readFileSync(path.join(ARREL, 'index.html'), 'utf8') + fs.readdirSync(path.join(ARREL, 'js')).map(f => fs.readFileSync(path.join(ARREL, 'js', f), 'utf8')).join('\n');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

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
fs.mkdirSync(path.join(ARREL, 'manual'), { recursive: true });
let fets = 0, mal = 0;
for (const doc of DOCS.length ? DOCS : ['manual', 'pont'])
for (const l of IDIOMES.length ? IDIOMES : ['ca', 'es', 'fr', 'en']) {
  const plantilla = path.join(AQUI, `${doc}.${l}.html`);
  if (!fs.existsSync(plantilla)) { console.log(`  falta ${doc}.${l}.html`); mal++; continue; }
  if (doc === 'manual' && !fs.existsSync(path.join(AQUI, 'captures', l))) { console.log(`  falten les captures (${l}): node eines/manual/captures.mjs ${l}`); mal++; continue; }
  const IX = ['es', 'fr', 'en'].indexOf(l);
  const prob = [];
  // [[botó]] -> el text del botó a l'app, en aquest idioma
  const html = fs.readFileSync(plantilla, 'utf8').replaceAll('@L@', l).replace(/\[\[(.+?)\]\]/g, (m, k) => {
    if (!F[k] && !FONT.includes(k)) prob.push('botó que no és a l\'app: «' + k + '»');
    if (IX >= 0 && !(F[k] && F[k][IX])) prob.push('botó sense traducció: «' + k + '»');
    return '<span class="tecla">' + esc(IX >= 0 && F[k] ? F[k][IX] : k) + '</span>';
  }).replace(/\{\{(.+?)\}\}/g, (m, k) => {   // {{text}}: un text de l'app sense format de botó
    if (!F[k] && !FONT.includes(k)) prob.push('text que no és a l\'app: «' + k + '»');
    if (IX >= 0 && !(F[k] && F[k][IX])) prob.push('text sense traducció: «' + k + '»');
    return esc(IX >= 0 && F[k] ? F[k][IX] : k);
  });
  const tmp = path.join(AQUI, `_${doc}.${l}.html`);
  fs.writeFileSync(tmp, html);
  try {
    await p.goto(pathToFileURL(tmp).href);
    await p.waitForLoadState('networkidle');
    await p.evaluate(() => document.fonts.ready);
    // les captures de diàlegs (data-dialeg): es retalla el fons fosc de dalt; data-dialeg="990" fixa l'alçada (px de la captura)
    const mf = path.join(AQUI, 'captures', l, 'mides.json');
    const mides = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : {};
    prob.push(...await p.evaluate(M => {
      const r = [];
      document.querySelectorAll('.mobil[data-dialeg]').forEach(c => {
        const img = c.querySelector('img'), nom = img.getAttribute('src').split('/').pop().replace(/\.\w+$/, ''), m = M[nom];
        if (!m) { r.push('sense mides: ' + nom); return; }
        const o = Math.max(0, m.dalt - 40), fi = Math.min(m.alt, m.baix + 30), alt = +c.dataset.dialeg || fi - o;
        c.style.aspectRatio = '780 / ' + alt; img.style.marginTop = (-o / 7.8) + '%';
      });
      return r;
    }, mides));
    await p.waitForTimeout(100);
    // cap imatge trencada ni cap pàgina que vessi
    prob.push(...await p.evaluate(() => {
      const r = [];
      document.querySelectorAll('img').forEach(i => { if (!i.naturalWidth) r.push('imatge: ' + i.getAttribute('src')); });
      document.querySelectorAll('section.pag').forEach((s, n) => {
        const peu = s.querySelector('.peu');
        const lim = peu ? peu.getBoundingClientRect().top : s.getBoundingClientRect().bottom;
        for (const e of s.querySelectorAll('*')) {
          if (e === peu || peu && peu.contains(e)) continue;
          if (e.getBoundingClientRect().bottom > lim + 1 && !e.closest('.mobil')) { r.push(`pàgina ${n + 1}: el contingut vessa`); break; }
        }
      });
      return r;
    }));
    const sortida = path.join(ARREL, 'manual', NOMS[doc] + (l === 'ca' ? '' : '-' + l) + '.pdf');
    await p.pdf({ path: sortida, format: 'A4', printBackground: true, preferCSSPageSize: true });
    const n = await p.locator('section.pag').count();
    if (PAGINES) {
      fs.mkdirSync(PAGINES, { recursive: true });
      for (let i = 0; i < n; i++) await p.locator('section.pag').nth(i).screenshot({ path: path.join(PAGINES, `${doc}-${l}-${i + 1}.png`) });
    }
    const kb = Math.round(fs.statSync(sortida).size / 1024);
    console.log(`${prob.length ? 'COMPTE' : 'ok    '} ${path.relative(ARREL, sortida)} · ${n} pàgines · ${kb} kB${prob.length ? '\n         ' + prob.join('\n         ') : ''}`);
    if (prob.length) mal++; else fets++;
  } finally { fs.rmSync(tmp, { force: true }); }
}
await nav.close();
console.log(`${fets} PDF fets${mal ? ', ' + mal + ' amb problemes' : ''}`);
process.exit(mal ? 1 : 0);
