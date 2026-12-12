// Xoriguer Futbol · ajudes de navegació per a les proves de navegador (2.8: menú per seccions).
//   anar(p, 'calendari')       obre una pàgina del menú (al mòbil, si no és a la barra de baix, passa per «Més»)
//   seccio(p, 'Comptes')       obre una pàgina del club pel nom que tenia a la 2.7 (Resum, Panell, Comptes, Protecció...)
//   clica(p, selector)         clica un botó; si és dins del menú «Més» de la capçalera, l'obre abans
export async function anar(p, v) {
  const b = p.locator(`#nav button[data-v=${v}]`);
  if (!(await b.isVisible())) {
    // el menú «Més» potser ja era obert (el botó l'obre i el tanca)
    if (!(await p.evaluate(() => document.body.classList.contains('nav-obert')))) await p.click('#nav-mes');
    if (!(await b.isVisible())) { await p.click('#nav-mes'); await p.click('#nav-mes'); }
  }
  await b.click();
}
const SECCIONS = {
  Resum: ['club'], Panell: ['equips'], Documents: ['docs', 'Jugadors'], Camps: ['camps'], Equipacions: ['equipacions'],
  Tresoreria: ['treso', 'Cobraments'], Comptes: ['treso', 'Comptes'], Loteria: ['treso', 'Loteria'],
  'Protecció': ['docs', 'Personal i protecció'], Inscripcions: ['inscripcions'],
};
export async function seccio(p, nom) {
  const [v, seg] = SECCIONS[nom];
  await anar(p, v);
  if (seg) await p.click(`#v-club .seg-pag button:has-text("${seg}")`);
}
export async function clica(p, sel) {
  const b = p.locator(sel).first();
  if (!(await b.isVisible())) await p.locator('.vista.on .pag-cap .mes-b').first().click();
  await b.click();
}
// 2.15: les còpies i els fitxers d'equip demanen una contrasenya. Omple el diàleg (desar o obrir)
export async function contrasenyaFitxer(p, pw = 'fitxer-de-prova-1') {
  await p.waitForSelector('.dialeg input[type=password]');
  const camps = p.locator('.dialeg input[type=password]');
  for (let i = 0; i < await camps.count(); i++) await camps.nth(i).fill(pw);
  await p.click('.dialeg .botons.fi button:not(.sec)');
}
