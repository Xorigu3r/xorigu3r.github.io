// Xoriguer Textos · corrector de gramàtica i d'estil sense connexió (regles pròpies, com les més habituals de LanguageTool).
// revisa(text, lang) → [{ de, fins, msg, sug: [], tipus: 'gram' | 'estil' }]. Els missatges són claus de T_() (en català).
// Les regles estan pensades per no molestar: només errors clars i, com a «estil», recomanacions.

const L = '\\p{L}';
const NO_L_ABANS = `(?<![${L}\\p{N}'’·-])`;
const NO_L_DESPRES = `(?![${L}\\p{N}'’·])`;
/** expressió amb límits de paraula que funcionen amb accents */
const P = (s, flags = 'giu') => new RegExp(NO_L_ABANS + s + NO_L_DESPRES, flags);

// conserva la majúscula inicial de l'original
function comLOriginal(orig, nou) {
  if (!nou) return nou;
  const c = orig.charAt(0);
  return c !== c.toLocaleLowerCase() ? nou.charAt(0).toLocaleUpperCase() + nou.slice(1) : nou;
}

const VOCAL = "h?[aeoàèéòóAEOÀÈÉÒÓ]|h?[iuíúïüIUÍÚÏÜ](?![aeiouàèéíòóúAEIOUÀÈÉÍÒÓÚ])";

// ── regles comunes ──
function comunes(lang) {
  const r = [
    { re: P(`(${L}+)\\s+\\1`), msg: 'Paraula repetida', sug: (m) => [m[1]], tipus: 'gram',
      filtre: (m) => !/^(nous|vous|que|si|ha|ah|eh|oh|bla|xiu|pam|tic|toc)$/i.test(m[1]) && m[1].length > 0 },
    { re: / {2,}/gu, msg: "Hi ha més d'un espai", sug: () => [' '], tipus: 'gram' },
  ];
  if (lang !== 'fr') r.push({ re: /(?<=\p{L}|\p{N}|[»”)]) +(?=[,.;:!?](?:\s|$))/gu, msg: "Sobra l'espai abans del signe de puntuació", sug: () => [''], tipus: 'gram' });
  r.push({ re: /(?<=\p{L})([,;])(?=\p{L})/gu, msg: 'Falta un espai després del signe de puntuació', sug: (m) => [m[1] + ' '], tipus: 'gram' });
  r.push({ re: /(?<=\p{Ll}{2})\.(?=\p{Lu}\p{Ll})/gu, msg: 'Falta un espai després del punt', sug: () => ['. '], tipus: 'gram' });
  return r;
}

// ── català ──
const TENIR = '(?:tinc|tens|té|tenim|teniu|tenen|tenia|tenies|teníem|teníeu|tenien|tindré|tindràs|tindrà|tindrem|tindreu|tindran|tindria|tindries|tindríem|tindríeu|tindrien|tingué|tingut|tenir|tenint|tingui|tinguis|tinguem|tingueu|tinguin|tingués|tinguessis|tinguéssim|tinguessin)';
const HAVER = { tinc: 'he', tens: 'has', 'té': 'ha', tenim: 'hem', teniu: 'heu', tenen: 'han', tenia: 'havia', tenies: 'havies', 'teníem': 'havíem', 'teníeu': 'havíeu', tenien: 'havien', 'tindré': 'hauré', 'tindràs': 'hauràs', 'tindrà': 'haurà', tindrem: 'haurem', tindreu: 'haureu', tindran: 'hauran', tindria: 'hauria', tindries: 'hauries', 'tindríem': 'hauríem', 'tindríeu': 'hauríeu', tindrien: 'haurien', tenir: 'haver', tenint: 'havent', tingut: 'hagut', tingui: 'hagi', tinguis: 'hagis', tinguem: 'hàgim', tingueu: 'hàgiu', tinguin: 'hagin' };

const CA = [
  // contraccions
  { re: P(`(a|de|per|ca) (el|els)(?=\\s+(?!h?[aeiouàèéíòóú])${L})`), msg: 'Cal fer la contracció', tipus: 'gram',
    sug: (m) => [comLOriginal(m[1], { a: 'a', de: 'de', per: 'pe', ca: 'ca' }[m[1].toLowerCase()] + (m[2].toLowerCase() === 'el' ? 'l' : 'ls'))] },
  // apostrofació
  { re: new RegExp(NO_L_ABANS + `(el|de) (?=(?:${VOCAL})${L})`, 'giu'), msg: "Cal apostrofar", tipus: 'gram',
    filtre: (m, t, i) => !/^(el|els|ui|ioga|iogurt|iode|iot|ió|ions|hiat|hiena|huit|ianqui|iaia|iuan)(?![\p{L}'’])/iu.test(t.slice(i + m[0].length)),
    sug: (m) => [comLOriginal(m[1], m[1].toLowerCase() === 'el' ? "l'" : "d'")] },
  { re: new RegExp(NO_L_ABANS + `(la) (?=h?[aeoàèéòóíúAEOÀÈÉÒÓÍÚ]${L})`, 'giu'), msg: "Cal apostrofar", tipus: 'gram',
    filtre: (m, t, i) => !/^(una|anormal|asimetria|anul·lació)\b/i.test(t.slice(i + m[0].length)), sug: (m) => [comLOriginal(m[1], "l'")] },
  // castellanismes i expressions incorrectes
  { re: new RegExp(NO_L_ABANS + `(${TENIR}) que(?:( )(?=(?:${VOCAL})${L})|${NO_L_DESPRES})`, 'giu'), msg: "«Tenir que» és un castellanisme: fes servir «haver de» o «caldre»", tipus: 'gram',
    sug: (m) => { const h = HAVER[m[1].toLowerCase()]; return h ? [comLOriginal(m[1], h + (m[2] ? " d'" : ' de'))] : []; } },
  { re: P('hi ha que'), msg: "«Hi ha que» és un castellanisme: fes servir «cal» o «s'ha de»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'cal'), comLOriginal(m[0], "s'ha de")] },
  { re: P('hi havia que'), msg: "«Hi havia que» és un castellanisme: fes servir «calia» o «s'havia de»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'calia'), comLOriginal(m[0], "s'havia de")] },
  { re: P('lo que'), msg: "«Lo que» és un castellanisme: fes servir «el que» o «allò que»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'el que'), comLOriginal(m[0], 'allò que')] },
  { re: P('lo (millor|pitjor|primer|últim|important|bo|dolent|mateix|meu|teu|seu|nostre|vostre|bonic|normal|contrari|demés)'), msg: "L'article neutre «lo» no és correcte: fes servir «el»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'el ' + m[1])] },
  { re: P('degut a'), msg: "Millor «a causa de» o «per»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'a causa de'), comLOriginal(m[0], 'per')] },
  { re: P('en base a'), msg: "Millor «a partir de», «d'acord amb» o «sobre la base de»", tipus: 'gram', sug: (m) => ["a partir de", "d'acord amb", 'sobre la base de'].map((x) => comLOriginal(m[0], x)) },
  { re: P('a nivell de'), msg: "Expressió poc recomanable: «pel que fa a», «quant a» o «en l'àmbit de»", tipus: 'estil', sug: (m) => ['pel que fa a', 'quant a', "en l'àmbit de"].map((x) => comLOriginal(m[0], x)) },
  { re: P('en quant a'), msg: "Sobra «en»: «quant a» o «pel que fa a»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'quant a'), comLOriginal(m[0], 'pel que fa a')] },
  { re: P('contra més'), msg: "Fes servir «com més»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'com més')] },
  { re: P('contra menys'), msg: "Fes servir «com menys»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'com menys')] },
  { re: P('a por'), msg: "«A por» no és correcte: «a buscar» o «per»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'a buscar'), comLOriginal(m[0], 'per')] },
  { re: P('donat que'), msg: "Millor «atès que», «com que» o «ja que»", tipus: 'estil', sug: (m) => ['atès que', 'com que', 'ja que'].map((x) => comLOriginal(m[0], x)) },
  { re: P('de cara a'), msg: "Millor «per a», «per» o «amb vista a»", tipus: 'estil', sug: (m) => ['per a', 'per', 'amb vista a'].map((x) => comLOriginal(m[0], x)) },
  { re: P('(bueno|vale|pues|entonces|luego|hasta|desde|osigui|sigués|vamos)'), msg: "Paraula castellana", tipus: 'gram',
    filtre: (m) => m[1].toLowerCase() !== 'vale' && m[1].toLowerCase() !== 'sigués',
    sug: (m) => ({ bueno: ['bé', 'doncs'], pues: ['doncs'], entonces: ['aleshores', 'llavors'], luego: ['després'], hasta: ['fins'], desde: ['des de'], osigui: ['o sigui'], vamos: ['som-hi', 'anem'] }[m[1].toLowerCase()] || []).map((x) => comLOriginal(m[1], x)) },
  { re: P('(?:es|és) per això que'), msg: "Millor «per això»", tipus: 'estil', sug: (m) => [comLOriginal(m[0], 'per això')] },
  { re: P('(?:vaig|vas|va|anem|aneu|van) a (?:fer|dir|ser|estar|tenir|poder|haver)'), msg: "Per parlar del futur, millor el futur: «faré», «diré»…", tipus: 'estil', sug: () => [] },
];

// ── castellà ──
const ES = [
  { re: P('(a|de) (el)(?=\\s+\\p{Ll})', 'gu'), msg: 'Cal fer la contracció', tipus: 'gram', sug: (m) => [comLOriginal(m[1], m[1].toLowerCase() === 'a' ? 'al' : 'del')] },
  { re: P('hubieron(?!\\s+\\p{L}*(?:ado|ido|ído|echo|icho|ierto|uesto|ito|uelto|oto|uerto|eso)(?!\\p{L}))'), msg: "Amb el sentit d'«existir», «haber» és impersonal: «hubo»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'hubo')] },
  { re: P('habían (muchos|muchas|varios|varias|pocos|pocas|unos|unas|algunos|algunas|bastantes|demasiados|demasiadas|dos|tres|cuatro|cinco|cientos|miles)'), msg: "Amb el sentit d'«existir», «haber» és impersonal: «había»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'había ' + m[1])] },
  { re: P('habrán (muchos|muchas|varios|varias|pocos|pocas|unos|unas|algunos|algunas)'), msg: "Amb el sentit d'«existir», «haber» és impersonal: «habrá»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'habrá ' + m[1])] },
  { re: P('haiga'), msg: "La forma correcta és «haya»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'haya')] },
  { re: P('(pienso|creo|opino|considero|supongo|dijo|dije|digo|imagino|parece) de que'), msg: "Dequeisme: sobra «de»", tipus: 'gram', sug: (m) => [m[1] + ' que'] },
  { re: P('(detrás|delante|encima|debajo|cerca|enfrente|alrededor|dentro|fuera) (mío|mía|tuyo|tuya|suyo|suya|nuestro|nuestra|vuestro|vuestra)'), msg: "Millor «detrás de mí», «delante de ti»…", tipus: 'gram',
    sug: (m) => [m[1] + ' de ' + ({ 'mío': 'mí', 'mía': 'mí', tuyo: 'ti', tuya: 'ti', suyo: 'él', suya: 'ella', nuestro: 'nosotros', nuestra: 'nosotras', vuestro: 'vosotros', vuestra: 'vosotras' }[m[2].toLowerCase()])] },
  { re: P('a grosso modo'), msg: "És «grosso modo», sense «a»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'grosso modo')] },
  { re: P('de motu propio'), msg: "És «motu proprio»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'motu proprio')] },
  { re: P('en relación a'), msg: "Millor «en relación con» o «con relación a»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'en relación con'), comLOriginal(m[0], 'con relación a')] },
  { re: P('bajo mi punto de vista'), msg: "Millor «desde mi punto de vista»", tipus: 'gram', sug: (m) => [comLOriginal(m[0], 'desde mi punto de vista')] },
  { re: P('más (mejor|peor|mayor|menor)'), msg: "«Más» sobra davant d'un comparatiu", tipus: 'gram', sug: (m) => [m[1]] },
  { re: P('por contra'), msg: "Millor «por el contrario»", tipus: 'estil', sug: (m) => [comLOriginal(m[0], 'por el contrario')] },
  { re: P('en base a'), msg: "Millor «con base en», «basándose en» o «a partir de»", tipus: 'estil', sug: (m) => ['con base en', 'basándose en', 'a partir de'].map((x) => comLOriginal(m[0], x)) },
  { re: P('a nivel de'), msg: "Expressió poc recomanable: «en cuanto a» o «respecto a»", tipus: 'estil', sug: (m) => ['en cuanto a', 'respecto a'].map((x) => comLOriginal(m[0], x)) },
  { re: P('(?:la|una) (agua|águila|alma|arma|aula|hacha|hambre|área|ancla|ave|asa|haba|hada)'), msg: "Davant de «a» tònica va «el» o «un»", tipus: 'gram',
    sug: (m) => [comLOriginal(m[0], (m[0].toLowerCase().startsWith('la') ? 'el ' : 'un ') + m[1])] },
];

const EN = [
  { re: new RegExp(NO_L_ABANS + '(a) (?=[aeio]\\p{L})', 'giu'), msg: "Davant de so vocàlic va «an»", tipus: 'gram', sug: (m) => [comLOriginal(m[1], 'an')],
    filtre: (m, t, i) => !/^(one|once|eu|uni|use|usu|euro|ukr|uti)/i.test(t.slice(i + m[0].length)) },
  { re: P('(could|should|would|must) of'), msg: "Va «have», no «of»", tipus: 'gram', sug: (m) => [m[1] + ' have'] },
];

const REGLES = { ca: CA, es: ES, en: EN, fr: [] };
const MAX_PARAULES = 50;

export const ignorades = new Set();
export function ignora(e) { ignorades.add(e.msg + '|' + e.text.toLowerCase()); }

/** Errors d'un paràgraf (text pla; els nodes que no són text hi són com a \uFFFC) */
export function revisa(text, lang, { estil = true } = {}) {
  const out = [];
  const regles = [...comunes(lang), ...(REGLES[lang] || [])];
  for (const r of regles) {
    if (!estil && r.tipus === 'estil') continue;
    r.re.lastIndex = 0;
    let m;
    while ((m = r.re.exec(text))) {
      if (!m[0].length) { r.re.lastIndex++; continue; }
      if (r.filtre && !r.filtre(m, text, m.index)) continue;
      const e = { de: m.index, fins: m.index + m[0].length, msg: r.msg, sug: r.sug ? r.sug(m).filter((s) => s !== m[0]) : [], tipus: r.tipus, text: m[0] };
      if (!e.msg || ignorades.has(e.msg + '|' + e.text.toLowerCase())) continue;
      out.push(e);
    }
  }
  // frases molt llargues
  if (estil) {
    const fr = /[^.!?…]+[.!?…]*/gu;
    let m;
    while ((m = fr.exec(text))) {
      const n = (m[0].match(/\p{L}+/gu) || []).length;
      if (n > MAX_PARAULES) {
        const ini = m.index + (m[0].length - m[0].trimStart().length);
        const e = { de: ini, fins: m.index + m[0].trimEnd().length, msg: 'Frase molt llarga ({0} paraules): potser es pot partir', arg: n, sug: [], tipus: 'estil', text: '' };
        if (!ignorades.has(e.msg + '|')) out.push(e);
      }
    }
  }
  // sense encavalcaments (es queda el primer)
  out.sort((a, b) => a.de - b.de || (a.tipus === 'gram' ? -1 : 1));
  const net = [];
  for (const e of out) if (!net.length || e.de >= net[net.length - 1].fins || e.msg.startsWith('Frase molt')) net.push(e);
  return net;
}
