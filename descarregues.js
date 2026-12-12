// Xoriguer · pàgina de descàrregues (abans era un <script> en línia: la CSP no en deixa cap)
"use strict";
const VERSIONS = "https://xoriguer.dev/versions/";
const PAGE = location.origin + location.pathname;
const TX = {
ca:{apkHelp:"Play Protect no et deixa instal·lar l’APK?",apkTitle:"Com s’instal·la una APK d’Android (i Play Protect)",apk1:"Baixa l’APK i obre el fitxer (Baixades o la notificació del navegador).",apk2:"Si diu que no es poden instal·lar apps d’aquest origen: <b>Configuració</b> → activa <b>Permet d’aquesta font</b>.",apk3:"Si surt <b>«Bloquejada per Play Protect»</b>: <b>Més detalls → Instal·la igualment</b>.",apkOff:"Si no hi ha «Instal·la igualment», desactiva Play Protect una estona:",apk4:"<b>Play Store</b> → la teva <b>foto</b> (a dalt a la dreta) → <b>Play Protect</b> → roda dentada <b>⚙</b> → desactiva <b>Analitza les aplicacions amb Play Protect</b>.",apk5:"Instal·la l’APK i obre-la un cop.",apk6:"Torna a Play Protect i <b>torna’l a activar</b>. Si avisa d’aquesta app, tria <b>Ignora</b>, no «Desinstal·la».",apkWhy:"Google avisa de totes les apps que no venen de Play Store. Les apps Xoriguer no porten anuncis ni rastrejadors.",
 sub:"Programes i apps de la família Xoriguer. Gratis.",beta:"Beta",betaTest:"Beta · Fase de proves",mac:"Baixa per a Mac",linux:"Baixa per a Linux",macNote:"Mac amb xip Apple (M1 o més nou). El primer cop: <b>Configuració del Sistema → Privacitat i seguretat → Obre igualment</b>.",linuxNote:"Linux (Ubuntu 22.04 o més nou, Mint, Debian 12…): descomprimeix-lo i obre <b>XoriguerAcobert</b>.",win:"Baixa per a Windows",winSoon:"Windows: aviat",apk:"Baixa l’APK (Android)",
 open:"Obre l’app web",install:"Com s’instal·la?",webSoon:"App web: aviat",o:" o ",onlyPc:"Programa per a ordinador amb <b>Windows</b>: obre aquesta pàgina des de l’ordinador per baixar-lo.",
 smart:"Si Windows diu que «ha protegit l’equip»: <b>Més informació → Executa igualment</b>. Les dades es guarden al teu ordinador i no s’esborren en actualitzar.",
 health:"⚕️ No substitueix el criteri mèdic.",web:"Web",pcP:"Windows",mob:"Mòbil",news:"Novetats",capt:"Captures",estr:"estrelles",estr1:"estrella",valora:"Puntua’l",vot:"vot",vots:"vots",baix1:"baixada",baix:"baixades",sense:"Encara no té vots: sigues el primer!",gracies:"Gràcies pel vot!",jo:"Aquest aparell és teu: el vot no compta.",massa:"Ja s’han fet massa vots des d’aquesta connexió.",errv:"No s’ha pogut desar el vot. Torna-ho a provar.",ant:"Anterior",seg:"Següent",
 howTitle:"Com s’instal·la una app web al mòbil o a l’ordinador",ios:"iPhone i iPad",ios1:"Obre l’app amb el <b>Safari</b>.",ios2:"Toca <b>Compartir</b> ⬆️ (el quadrat amb la fletxa).",ios3:"Tria <b>Afegeix a la pantalla d’inici</b> i després <b>Afegeix</b>.",
 and1:"Obre l’app amb el <b>Chrome</b>.",and2:"Toca el menú <b>⋮</b> i tria <b>Instal·la l’aplicació</b> (o <b>Afegeix a la pantalla d’inici</b>).",
 pc:"Ordinador",pc1:"Obre l’app amb el <b>Chrome</b> o l’<b>Edge</b>.",pc2:"Toca la icona d’instal·lar <b>⊕</b> de la barra d’adreces.",
 share:"Comparteix aquesta pàgina",shareText:"Programes i apps Xoriguer:",copied:"Enllaç copiat!",made:"Creat per Xavier Musté",
 donate:"Fes un donatiu",contact:"Contacte",write:"Escriu-me",donaT:"Dona suport a Xoriguer",donaD:"Totes les apps són gratis. Si et són útils i vols ajudar a fer-ne de noves, pots fer un donatiu voluntari, de l’import que vulguis.",donaB:"Fes un donatiu amb <b>PayPal</b>",contactD:"Idees, errors o dubtes:",all:"Totes",
 c_jocs:"Jocs",c_utils:"Productivitat",c_cuina:"Cuina",c_clubs:"Clubs",c_esport:"Esport",c_bicicleta:"Bicicleta",c_salut:"Salut",c_cotxe:"Cotxe",c_agricultura:"Agricultura"},
es:{apkHelp:"¿Play Protect no te deja instalar el APK?",apkTitle:"Cómo se instala un APK de Android (y Play Protect)",apk1:"Descarga el APK y abre el archivo (Descargas o la notificación del navegador).",apk2:"Si dice que no se pueden instalar apps de este origen: <b>Ajustes</b> → activa <b>Permitir de esta fuente</b>.",apk3:"Si sale <b>«Bloqueada por Play Protect»</b>: <b>Más detalles → Instalar de todas formas</b>.",apkOff:"Si no aparece «Instalar de todas formas», desactiva Play Protect un momento:",apk4:"<b>Play Store</b> → tu <b>foto</b> (arriba a la derecha) → <b>Play Protect</b> → rueda dentada <b>⚙</b> → desactiva <b>Analizar aplicaciones con Play Protect</b>.",apk5:"Instala el APK y ábrelo una vez.",apk6:"Vuelve a Play Protect y <b>actívalo otra vez</b>. Si avisa de esta app, elige <b>Ignorar</b>, no «Desinstalar».",apkWhy:"Google avisa de todas las apps que no vienen de Play Store. Las apps Xoriguer no llevan anuncios ni rastreadores.",
 sub:"Programas y apps de la familia Xoriguer. Gratis.",beta:"Beta",betaTest:"Beta · Fase de pruebas",mac:"Descargar para Mac",linux:"Descargar para Linux",macNote:"Mac con chip Apple (M1 o posterior). La primera vez: <b>Ajustes del Sistema → Privacidad y seguridad → Abrir igualmente</b>.",linuxNote:"Linux (Ubuntu 22.04 o posterior, Mint, Debian 12…): descomprímelo y abre <b>XoriguerAcobert</b>.",win:"Descargar para Windows",winSoon:"Windows: pronto",apk:"Descargar el APK (Android)",
 open:"Abrir la app web",install:"¿Cómo se instala?",webSoon:"App web: pronto",o:" o ",onlyPc:"Programa para ordenador con <b>Windows</b>: abre esta página desde el ordenador para descargarlo.",
 smart:"Si Windows dice que «ha protegido el equipo»: <b>Más información → Ejecutar de todas formas</b>. Los datos se guardan en tu ordenador y no se borran al actualizar.",
 health:"⚕️ No sustituye el criterio médico.",web:"Web",pcP:"Windows",mob:"Móvil",news:"Novedades",capt:"Capturas",estr:"estrellas",estr1:"estrella",valora:"Puntúalo",vot:"voto",vots:"votos",baix1:"descarga",baix:"descargas",sense:"Aún no tiene votos: ¡sé el primero!",gracies:"¡Gracias por tu voto!",jo:"Este dispositivo es tuyo: el voto no cuenta.",massa:"Ya se han hecho demasiados votos desde esta conexión.",errv:"No se ha podido guardar el voto. Vuelve a intentarlo.",ant:"Anterior",seg:"Siguiente",
 howTitle:"Cómo se instala una app web en el móvil o en el ordenador",ios:"iPhone y iPad",ios1:"Abre la app con <b>Safari</b>.",ios2:"Toca <b>Compartir</b> ⬆️ (el cuadrado con la flecha).",ios3:"Elige <b>Añadir a pantalla de inicio</b> y luego <b>Añadir</b>.",
 and1:"Abre la app con <b>Chrome</b>.",and2:"Toca el menú <b>⋮</b> y elige <b>Instalar aplicación</b> (o <b>Añadir a pantalla de inicio</b>).",
 pc:"Ordenador",pc1:"Abre la app con <b>Chrome</b> o <b>Edge</b>.",pc2:"Toca el icono de instalar <b>⊕</b> de la barra de direcciones.",
 share:"Compartir esta página",shareText:"Programas y apps Xoriguer:",copied:"¡Enlace copiado!",made:"Creado por Xavier Musté",
 donate:"Haz un donativo",contact:"Contacto",write:"Escríbeme",donaT:"Apoya a Xoriguer",donaD:"Todas las apps son gratis. Si te son útiles y quieres ayudar a crear otras nuevas, puedes hacer un donativo voluntario, del importe que quieras.",donaB:"Haz un donativo con <b>PayPal</b>",contactD:"Ideas, errores o dudas:",all:"Todas",
 c_jocs:"Juegos",c_utils:"Productividad",c_cuina:"Cocina",c_clubs:"Clubes",c_esport:"Deporte",c_bicicleta:"Bicicleta",c_salut:"Salud",c_cotxe:"Coche",c_agricultura:"Agricultura"},
fr:{apkHelp:"Play Protect bloque l’installation de l’APK ?",apkTitle:"Installer un APK Android (et Play Protect)",apk1:"Téléchargez l’APK et ouvrez le fichier (Téléchargements ou la notification du navigateur).",apk2:"S’il refuse les applis de cette source : <b>Paramètres</b> → activez <b>Autoriser cette source</b>.",apk3:"Si « <b>Bloquée par Play Protect</b> » s’affiche : <b>Plus de détails → Installer quand même</b>.",apkOff:"Sans « Installer quand même », désactivez Play Protect un moment :",apk4:"<b>Play Store</b> → votre <b>photo</b> (en haut à droite) → <b>Play Protect</b> → roue dentée <b>⚙</b> → désactivez <b>Analyser les applications avec Play Protect</b>.",apk5:"Installez l’APK et ouvrez-le une fois.",apk6:"Revenez à Play Protect et <b>réactivez-le</b>. S’il signale cette appli, choisissez <b>Ignorer</b>, pas « Désinstaller ».",apkWhy:"Google signale toutes les applis qui ne viennent pas du Play Store. Les applis Xoriguer n’ont ni publicité ni traceurs.",
 sub:"Logiciels et applis de la famille Xoriguer. Gratuits.",beta:"Bêta",betaTest:"Bêta · Phase de test",mac:"Télécharger pour Mac",linux:"Télécharger pour Linux",macNote:"Mac avec puce Apple (M1 ou plus récent). La première fois : <b>Réglages Système → Confidentialité et sécurité → Ouvrir quand même</b>.",linuxNote:"Linux (Ubuntu 22.04 ou plus récent, Mint, Debian 12…) : décompressez-le et ouvrez <b>XoriguerAcobert</b>.",win:"Télécharger pour Windows",winSoon:"Windows : bientôt",apk:"Télécharger l’APK (Android)",
 open:"Ouvrir l’appli web",install:"Comment l’installer ?",webSoon:"Appli web : bientôt",o:" ou ",onlyPc:"Logiciel pour ordinateur <b>Windows</b> : ouvrez cette page depuis l’ordinateur pour le télécharger.",
 smart:"Si Windows affiche « Windows a protégé votre ordinateur » : <b>Informations complémentaires → Exécuter quand même</b>. Vos données restent sur votre ordinateur et ne sont pas effacées lors des mises à jour.",
 health:"⚕️ Ne remplace pas l’avis médical.",web:"Web",pcP:"Windows",mob:"Mobile",news:"Nouveautés",capt:"Captures d’écran",estr:"étoiles",estr1:"étoile",valora:"Notez-le",vot:"vote",vots:"votes",baix1:"téléchargement",baix:"téléchargements",sense:"Pas encore de votes : soyez le premier !",gracies:"Merci pour votre vote !",jo:"Cet appareil est le vôtre : le vote ne compte pas.",massa:"Trop de votes depuis cette connexion.",errv:"Impossible d’enregistrer le vote. Réessayez.",ant:"Précédente",seg:"Suivante",
 howTitle:"Installer une appli web sur mobile ou ordinateur",ios:"iPhone et iPad",ios1:"Ouvrez l’appli avec <b>Safari</b>.",ios2:"Touchez <b>Partager</b> ⬆️ (le carré avec la flèche).",ios3:"Choisissez <b>Sur l’écran d’accueil</b> puis <b>Ajouter</b>.",
 and1:"Ouvrez l’appli avec <b>Chrome</b>.",and2:"Touchez le menu <b>⋮</b> et choisissez <b>Installer l’application</b>.",
 pc:"Ordinateur",pc1:"Ouvrez l’appli avec <b>Chrome</b> ou <b>Edge</b>.",pc2:"Cliquez sur l’icône d’installation <b>⊕</b> dans la barre d’adresse.",
 share:"Partager cette page",shareText:"Logiciels et applis Xoriguer :",copied:"Lien copié !",made:"Créé par Xavier Musté",
 donate:"Faire un don",contact:"Contact",write:"Écrivez-moi",donaT:"Soutenir Xoriguer",donaD:"Toutes les applis sont gratuites. Si elles vous sont utiles et que vous voulez aider à en créer d’autres, vous pouvez faire un don libre, du montant de votre choix.",donaB:"Faire un don avec <b>PayPal</b>",contactD:"Idées, bugs ou questions :",all:"Toutes",
 c_jocs:"Jeux",c_utils:"Productivité",c_cuina:"Cuisine",c_clubs:"Clubs",c_esport:"Sport",c_bicicleta:"Vélo",c_salut:"Santé",c_cotxe:"Voiture",c_agricultura:"Agriculture"},
en:{apkHelp:"Play Protect won’t let you install the APK?",apkTitle:"How to install an Android APK (and Play Protect)",apk1:"Download the APK and open the file (Downloads or the browser notification).",apk2:"If it says apps from this source can’t be installed: <b>Settings</b> → turn on <b>Allow from this source</b>.",apk3:"If you see <b>“Blocked by Play Protect”</b>: <b>More details → Install anyway</b>.",apkOff:"If there’s no “Install anyway”, turn Play Protect off for a moment:",apk4:"<b>Play Store</b> → your <b>profile picture</b> (top right) → <b>Play Protect</b> → gear <b>⚙</b> → turn off <b>Scan apps with Play Protect</b>.",apk5:"Install the APK and open it once.",apk6:"Go back to Play Protect and <b>turn it on again</b>. If it warns about this app, choose <b>Ignore</b>, not “Uninstall”.",apkWhy:"Google warns about every app that doesn’t come from the Play Store. Xoriguer apps have no ads or trackers.",
 sub:"Programs and apps from the Xoriguer family. Free.",beta:"Beta",betaTest:"Beta · Testing phase",mac:"Download for Mac",linux:"Download for Linux",macNote:"Mac with Apple chip (M1 or newer). The first time: <b>System Settings → Privacy &amp; Security → Open Anyway</b>.",linuxNote:"Linux (Ubuntu 22.04 or newer, Mint, Debian 12…): extract it and open <b>XoriguerAcobert</b>.",win:"Download for Windows",winSoon:"Windows: coming soon",apk:"Download the APK (Android)",
 open:"Open the web app",install:"How do I install it?",webSoon:"Web app: coming soon",o:" or ",onlyPc:"Desktop program for <b>Windows</b>: open this page on your computer to download it.",
 smart:"If Windows says it “protected your PC”: <b>More info → Run anyway</b>. Your data stays on your computer and is kept when you update.",
 health:"⚕️ Not a substitute for medical advice.",web:"Web",pcP:"Windows",mob:"Mobile",news:"What’s new",capt:"Screenshots",estr:"stars",estr1:"star",valora:"Rate it",vot:"vote",vots:"votes",baix1:"download",baix:"downloads",sense:"No votes yet: be the first!",gracies:"Thanks for your vote!",jo:"This device is yours: your vote doesn’t count.",massa:"Too many votes from this connection.",errv:"Couldn’t save your vote. Please try again.",ant:"Previous",seg:"Next",
 howTitle:"How to install a web app on your phone or computer",ios:"iPhone and iPad",ios1:"Open the app in <b>Safari</b>.",ios2:"Tap <b>Share</b> ⬆️ (the square with the arrow).",ios3:"Choose <b>Add to Home Screen</b>, then <b>Add</b>.",
 and1:"Open the app in <b>Chrome</b>.",and2:"Tap the <b>⋮</b> menu and choose <b>Install app</b> (or <b>Add to Home screen</b>).",
 pc:"Computer",pc1:"Open the app in <b>Chrome</b> or <b>Edge</b>.",pc2:"Click the install icon <b>⊕</b> in the address bar.",
 share:"Share this page",shareText:"Xoriguer programs and apps:",copied:"Link copied!",made:"Made by Xavier Musté",
 donate:"Donate",contact:"Contact",write:"Write to me",donaT:"Support Xoriguer",donaD:"All the apps are free. If you find them useful and want to help make new ones, you can make a voluntary donation of any amount.",donaB:"Donate with <b>PayPal</b>",contactD:"Ideas, bugs or questions:",all:"All",
 c_jocs:"Games",c_utils:"Productivity",c_cuina:"Cooking",c_clubs:"Clubs",c_esport:"Sport",c_bicicleta:"Bike",c_salut:"Health",c_cotxe:"Car",c_agricultura:"Farming"}};

// Textos de l'inici i de les fitxes que giren (estil Vidre)
Object.entries({
  ca:["programes · tots gratis","Programes que fan","la feina fàcil","Veure els programes","Apps d’Android","programes","idiomes","anuncis","Mira’l",
      "Passa el ratolí per una fitxa per girar-la. Fes-hi clic per veure-la sencera.","Toca una fitxa per girar-la. Toca-la un altre cop per veure-la sencera.","Tanca"],
  es:["programas · todos gratis","Programas que hacen","el trabajo fácil","Ver los programas","Apps de Android","programas","idiomas","anuncios","Ver más",
      "Pasa el ratón por una ficha para girarla. Haz clic para verla entera.","Toca una ficha para girarla. Tócala otra vez para verla entera.","Cerrar"],
  fr:["logiciels · tous gratuits","Des logiciels qui rendent","le travail facile","Voir les logiciels","Applis Android","logiciels","langues","publicités","Voir",
      "Survolez une fiche pour la retourner. Cliquez pour la voir en entier.","Touchez une fiche pour la retourner. Touchez-la encore pour la voir en entier.","Fermer"],
  en:["programs · all free","Programs that make","work easy","See the programs","Android apps","programs","languages","ads","See more",
      "Hover over a card to flip it. Click to see all of it.","Tap a card to flip it. Tap it again to see all of it.","Close"]})
  .forEach(([l, t]) => { const [hChip,h1a,h1b,bProg,bApk,xProg,xIdi,xAnu,mira,pistaR,pistaT,tanca] = t;
    Object.assign(TX[l], {hChip,h1a,h1b,bProg,bApk,xProg,xIdi,xAnu,mira,pistaR,pistaT,tanca}) });
const TACTIL = matchMedia("(hover: none)").matches;
Object.values(TX).forEach(T => { T.pista = TACTIL ? T.pistaT : T.pistaR });
// Textos de la barra de menú (estil Vidre)
Object.entries({ca:["Inici","Programes","Ajuda","Donatiu"],es:["Inicio","Programas","Ayuda","Donativo"],
  fr:["Accueil","Logiciels","Aide","Don"],en:["Home","Programs","Help","Donate"]})
  .forEach(([l,[a,b,c,d]]) => Object.assign(TX[l], {nInici:a, nProg:b, nAjuda:c, nDona:d}));

// Les còpies /ca/ /es/ /fr/ /en/ (munta.py, per als buscadors) porten <meta name="xoriguer-lang">
const FIXA = (document.querySelector('meta[name="xoriguer-lang"]') || {}).content || "";
let L = FIXA || (() => { let o = ""; try { o = localStorage.getItem("xoriguer_idioma") || "" } catch (e) {}
  if (TX[o]) return o;
  for (const l of (navigator.languages || [navigator.language])) { const c = String(l || "").slice(0, 2); if (TX[c]) return c }
  return "en" })();
const ua = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isAndroid = /Android/i.test(ua);
const isMobile = isIOS || isAndroid;
const VER = {};
// Versió al costat del nom. Amb programa de Windows: la seva (i la de l'APK, si té una altra numeració);
// només APK: la de l'APK; si no, la del versio.json.
function verText(v) {
  if (!v) return "";
  const pc = v.url ? v.versio : "", and = v.apk_versio || "";
  const txt = pc ? "v" + pc + (and && and !== pc ? " · Android " + and : "") : (and || v.versio) ? "v" + (and || v.versio) : "";
  return txt ? ` <span class="ver">${esc(txt)}</span>` : "";
}   // id -> {versio, url, notes} llegit del versio.json
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const okUrl = u => /^https:\/\//i.test(String(u || ""));
// ---- comptador de baixades i estrelles: Worker a https://api.xoriguer.dev (Cloudflare) ----
// La pàgina la pot servir GitHub Pages (xoriguer.dev o el mirall xorigu3r.github.io): els botons baixen directament el
// fitxer i, alhora, s'avisa el comptador amb sendBeacon. Si Cloudflare està bloquejat (LaLiga), tot funciona igual:
// no surten les estrelles i aquelles baixades no es compten.
const API = location.port === "8790" ? "" : "https://api.xoriguer.dev";   // 8790: wrangler dev (proves)
let AMB_API = false;   // es posa a true quan hi ha estadístiques (de l'API o de la còpia)
let COPIA = false;     // true: són de la còpia horària de GitHub (l'API no respon): es veuen, però no es pot votar
const STATS_COPIA = "https://raw.githubusercontent.com/Xorigu3r/xorigu3r.github.io/stats/stats.json";   // .github/workflows/stats.yml
let STATS = {};
const baixa = (p, plat, u) => `href="${esc(u)}" data-baixa="${esc(p.id + "|" + plat)}"`;
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("a[data-baixa]"); if (!a) return;
  try { navigator.sendBeacon(API + "/api/baixa", new Blob([a.dataset.baixa], { type: "text/plain" })) } catch (err) {}
});
const lsG = k => { try { return localStorage.getItem(k) || "" } catch (e) { return "" } };
const lsS = (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} };
const nf = (n, dec) => Number(n).toLocaleString(L, dec ? { minimumFractionDigits: 1, maximumFractionDigits: 1 } : {});
function aval(p) {
  if (!AMB_API) return `<span data-aval="${esc(p.id)}"></span>`;   // s'omple quan arriben les estrelles
  const T = TX[L], s = STATS[p.id] || {}, meu = +lsG("xv_" + p.id) || 0;
  const est = COPIA ? "" : [5, 4, 3, 2, 1].map(n => `<button type="button" data-vot="${n}"${n <= meu ? ' class="on"' : ""} aria-label="${n} ${esc(n === 1 ? T.estr1 : T.estr)}" title="${n} ${esc(n === 1 ? T.estr1 : T.estr)}">★</button>`).join("");
  const nota = s.v ? `<span><b>★ ${nf(s.e, 1)}</b> · ${nf(s.v)} ${s.v === 1 ? T.vot : T.vots}</span>` : COPIA ? "" : `<span>${T.sense}</span>`;
  return `<div class="aval" data-aval="${esc(p.id)}"><span class="estr" role="group" aria-label="${esc(T.valora)}">${est}</span>${nota}` +
    `${s.b ? `<span class="nb">⬇ ${nf(s.b)} ${s.b === 1 ? T.baix1 : T.baix}</span>` : ""}<span class="msg-av" aria-live="polite"></span></div>`;
}
function miniAval(p) {   // a la targeta de la llista: estrelles (plenes segons la mitjana), vots i baixades
  if (!AMB_API) return "";
  const T = TX[L], s = STATS[p.id] || {}, v = s.v || 0, e = v ? s.e : 0;
  const tt = v ? `★ ${nf(e, 1)} · ${nf(v)} ${v === 1 ? T.vot : T.vots}` : T.sense;
  return `<span class="ga" title="${esc(tt)}"><span class="mini-e" style="--e:${Math.round(e / 5 * 100)}%" aria-hidden="true">★★★★★</span>` +
    `<span>${v ? `<b>${nf(e, 1)}</b> · ` : ""}${nf(v)} ${v === 1 ? T.vot : T.vots}</span>${s.b ? `<span>⬇ ${nf(s.b)}</span>` : ""}</span>`;
}
function idAparell() {
  let d = lsG("xv_disp");
  if (!/^[\w-]{16,64}$/.test(d)) { d = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, "0")).join(""); lsS("xv_disp", d) }
  return d;
}
// Icones de plataforma dels botons (agafen el color del text del botó)
const SVG = (d, extra = "") => `<svg class="pi" viewBox="0 0 24 24" aria-hidden="true"${extra}>${d}</svg>`;
const ICO = {
  windows: SVG('<path d="M3 5.4 10.2 4.4v7.1H3zM11.2 4.2 21 2.8v8.7h-9.8zM3 12.5h7.2v7.1L3 18.6zM11.2 12.5H21v8.7l-9.8-1.4z"/>'),
  apple: SVG('<path d="M16.4 12.7c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.9-3.6.9-.7 0-1.9-.8-3.1-.8-1.6 0-3.1.9-3.9 2.4-1.7 2.9-.4 7.1 1.2 9.4.8 1.1 1.7 2.4 2.9 2.4 1.2-.1 1.6-.8 3-.8s1.8.8 3.1.7c1.3 0 2.1-1.2 2.9-2.3.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.4-.9-2.4-3.8zM14.1 5.6c.6-.8 1.1-1.9 1-3-1 0-2.1.6-2.8 1.4-.6.7-1.1 1.8-1 2.9 1.1.1 2.1-.5 2.8-1.3z"/>'),
  android: SVG('<path d="M6.2 10.2a5.8 5.8 0 0 1 11.6 0z"/><path d="M8.2 5.6 6.9 3.4M15.8 5.6l1.3-2.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" fill="none"/>' +
    '<circle cx="9.5" cy="7.9" r=".85" class="ull"/><circle cx="14.5" cy="7.9" r=".85" class="ull"/>' +
    '<rect x="6.2" y="11" width="11.6" height="7.6" rx="1.4"/><rect x="3.4" y="11" width="2" height="6" rx="1"/><rect x="18.6" y="11" width="2" height="6" rx="1"/>' +
    '<rect x="8.4" y="17.8" width="2" height="3.6" rx="1"/><rect x="13.6" y="17.8" width="2" height="3.6" rx="1"/>'),
  linux: SVG('<path d="M12 2.5c-2.2 0-3.6 1.8-3.6 4.3 0 1.3.3 2.2-.4 3.4-.9 1.5-2.6 3.6-2.6 6.2 0 .8.2 1.5.5 2.1-.9.4-1.6.9-1.6 1.6 0 .9 1.4 1.4 3.2 1.4 1.1 0 1.9-.3 2.4-.7h4.2c.5.4 1.3.7 2.4.7 1.8 0 3.2-.5 3.2-1.4 0-.7-.7-1.2-1.6-1.6.3-.6.5-1.3.5-2.1 0-2.6-1.7-4.7-2.6-6.2-.7-1.2-.4-2.1-.4-3.4 0-2.5-1.4-4.3-3.6-4.3z"/>' +
    '<circle cx="10.6" cy="6.8" r=".8" class="ull"/><circle cx="13.4" cy="6.8" r=".8" class="ull"/>'),
};

// captures del programa (productes.js → captures): miniatures que s'amplien amb un clic
const capSrc = (c, petita) => (FIXA ? "/" : "") + c.f + "-" + L + (petita ? "-p" : "") + ".webp";
function captures(p) {
  if (!p.captures || !p.captures.length) return "";
  return `<div class="capt" role="list" aria-label="${esc(TX[L].capt)}">` + p.captures.map((c, i) => {
    const t = (c.t || {})[L] || (c.t || {}).ca || "";
    return `<button type="button" role="listitem" data-cap="${esc(p.id)}" data-i="${i}"><img src="${esc(capSrc(c, 1))}" alt="${esc(t)}" width="480" height="288" loading="lazy"><span>${esc(t)}</span></button>` }).join("") + `</div>`;
}
function card(p) {
  const T = TX[L], v = VER[p.id];
  const senseWin = p.windows === false;
  const win = senseWin ? "" : (v && okUrl(v.url)) ? v.url : (okUrl(p.windows) ? p.windows : "");
  const web = okUrl(p.web) && !(p.webPC && isMobile) ? p.web : "";   // webPC: l'app web només és per a l'ordinador
  const apk = (v && okUrl(v.apk)) ? v.apk : (okUrl(p.apk) ? p.apk : "");
  const mac = (v && okUrl(v.mac)) ? v.mac : (okUrl(p.mac) ? p.mac : "");
  const linux = (v && okUrl(v.linux)) ? v.linux : (okUrl(p.linux) ? p.linux : "");
  const desktopOnly = !web && !apk;
  const ico = p.icona ? `<img class="ico" src="${esc(/^(https?:)?\//.test(p.icona) ? p.icona : (FIXA ? "/" : "") + p.icona)}" alt="${esc(p.nom)}" width="64" height="64" loading="lazy">`
                      : `<div class="ico ini">${esc(p.inicials || p.nom[0])}</div>`;
  const chips = [win || (p.versio && !senseWin) ? T.pcP : "", mac ? "Mac" : "", linux ? "Linux" : "", apk ? "Android" : "", web ? (p.webPC ? T.web : T.web + " · " + T.mob) : ""].filter(Boolean)
    .map(c => `<span class="chip">${esc(c)}</span>`).join("");
  const bWin = win ? `<a class="btn${isMobile ? " alt" : ""}" ${baixa(p, "win", win)} rel="noopener">${ICO.windows}${T.win}</a>`
                   : (!senseWin && (p.versio || p.windows !== undefined) ? `<span class="btn off">${T.winSoon}</span>` : "");
  const bWeb = web ? `<a class="btn${isMobile ? "" : " alt"}" href="${esc(web)}" target="_blank" rel="noopener">${p.webPC ? "" : `<span class="pis">${ICO.apple}${ICO.android}</span>`}${T.open}</a>`
                   : (p.web !== undefined && !p.webPC ? `<span class="btn off">${T.webSoon}</span>` : "");
  const bMac = mac ? `<a class="btn alt" ${baixa(p, "mac", mac)} rel="noopener">${ICO.apple}${T.mac}</a>` : "";
  const bLinux = linux ? `<a class="btn alt" ${baixa(p, "linux", linux)} rel="noopener">${ICO.linux}${T.linux}</a>` : "";
  const bApk = apk ? `<a class="btn alt" ${baixa(p, "apk", apk)} rel="noopener">${ICO.android}${T.apk}</a>` : "";
  // a cada aparell, primer el que hi funciona
  const acts = isMobile ? [bWeb, isAndroid ? bApk : "", bWin, bMac, bLinux] : [bWin, bMac, bLinux, bWeb, bApk];
  const notes = [];
  if (isMobile && desktopOnly) {
    const pcs = [win || !senseWin ? "Windows" : "", mac ? "Mac" : "", linux ? "Linux" : ""].filter(Boolean);
    const llista = pcs.length > 1 ? pcs.slice(0, -1).join(", ") + T.o + pcs[pcs.length - 1] : (pcs[0] || "Windows");
    notes.push(`<p class="nota">💻 ${T.onlyPc.replace("Windows", llista)}</p>`);
  }
  if (!isMobile && win) notes.push(`<p class="nota">${T.smart}</p>`);
  if (!isMobile && mac) notes.push(`<p class="nota">${T.macNote}</p>`);
  if (!isMobile && linux) notes.push(`<p class="nota">${(p.notaLinux || {})[L] || T.linuxNote}</p>`);
  if (v && v.notes) notes.push(`<p class="nota"><b>${T.news}:</b> ${esc(v.notes)}</p>`);
  if (web) notes.push(`<p class="nota"><a href="#ajuda" data-ajuda style="color:var(--or)">${T.install}</a></p>`);
  if (apk && (!isMobile || isAndroid)) notes.push(`<p class="nota"><a href="#ajuda-apk" data-ajuda="ajuda-apk" style="color:var(--or)">${T.apkHelp}</a></p>`);
  return `<section class="card" id="p-${esc(p.id)}">${ico}
    <h2>${esc(p.nom)}${p.beta ? ` <span class="tag">${p.beta === "proves" ? T.betaTest : T.beta}</span>` : ""}${verText(v)}</h2>
    <div><p class="desc">${esc((p.desc || {})[L] || (p.desc || {}).ca || "")}</p><div class="plat">${chips}</div>${aval(p)}</div>
    ${captures(p)}<div class="acts">${acts.filter(Boolean).join("")}</div>
    ${notes.join("")}${p.salut ? `<p class="salut">${T.health}</p>` : ""}</section>`;
}

// Categories: ordre de la pàgina (la cat de cada producte és a productes.js)
const CATEGORIES = [["jocs","🎲"],["utils","🧰"],["cuina","🍽️"],["clubs","🏆"],["esport","🏃"],["bicicleta","🚲"],["salut","❤️"],["cotxe","🚗"],["agricultura","🌾"]];
// Correu i PayPal es munten aquí (sencers no surten a l'HTML: menys correu brossa dels robots)
const MAIL = ["etrempat", "gmail.com"].join("@");
// PayPal: amb un compte personal, el botó «donate» de PayPal no funciona («no puede aceptar donativos»).
// Si hi ha PAYPAL_ME (el nom de paypal.me/NOM), s'usa aquest; si no, un pagament normal a l'adreça.
const PAYPAL_ME = "";
const PAYPAL = PAYPAL_ME ? "https://www.paypal.me/" + PAYPAL_ME
  : "https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=" + encodeURIComponent(MAIL) + "&item_name=" + encodeURIComponent("Donatiu Xoriguer") + "&currency_code=EUR";
const hashCat = () => { const h = location.hash.slice(1); return h === "android" || CATEGORIES.some(c => c[0] === h) ? h : "" };
const TINT = {jocs:"rgba(127,201,127,.3)",clubs:"rgba(242,101,15,.3)",utils:"rgba(255,168,46,.28)",cuina:"rgba(232,131,107,.3)",esport:"rgba(91,139,196,.35)",bicicleta:"rgba(79,179,191,.32)",salut:"rgba(224,108,140,.3)",cotxe:"rgba(179,157,219,.3)",agricultura:"rgba(139,195,74,.32)"};
const teApk = p => { const v = VER[p.id]; return (v && okUrl(v.apk)) || okUrl(p.apk) };
// fitxa que gira: davant la icona i les plataformes, darrere l'explicació
function gir(p, i) {
  const T = TX[L], v = VER[p.id];
  const win = p.windows !== false && ((v && okUrl(v.url)) || okUrl(p.windows));
  const web = okUrl(p.web), apk = teApk(p);
  const mac = (v && okUrl(v.mac)) || okUrl(p.mac), linux = (v && okUrl(v.linux)) || okUrl(p.linux);
  const plats = [win || (p.versio && p.windows !== false) ? "Windows" : "", mac ? "Mac" : "", linux ? "Linux" : "", apk ? "Android" : "", web ? T.web : ""].filter(Boolean);
  const ico = p.icona ? `<img src="${esc(/^(https?:)?\//.test(p.icona) ? p.icona : (FIXA ? "/" : "") + p.icona)}" alt="" width="88" height="88" loading="lazy">`
                      : `<span class="ico ini">${esc(p.inicials || p.nom[0])}</span>`;
  const vt = v ? (v.url ? v.versio : (v.apk_versio || v.versio)) : "";
  return `<button class="gir" type="button" id="p-${esc(p.id)}" data-id="${esc(p.id)}" style="--tint:${TINT[p.cat] || TINT.utils};animation-delay:${Math.min(i, 12) * 0.03}s"><span class="gir-in">` +
    `<span class="cara davant">${p.beta ? `<span class="tag">${p.beta === "proves" ? T.betaTest : T.beta}</span>` : ""}${ico}<b>${esc(p.nom)}</b><small>${esc(plats.join(" · "))}${vt ? (plats.length ? " · " : "") + "v" + esc(vt) : ""}</small>${miniAval(p)}</span>` +
    `<span class="cara darrere"><b>${esc(p.nom)}</b>${miniAval(p)}<p>${esc((p.desc || {})[L] || (p.desc || {}).ca || "")}</p><span class="mira">${T.mira}</span></span></span></button>`;
}
let CAT = hashCat();

function llista() {
  const T = TX[L], P = window.PRODUCTES || [];
  const usades = CATEGORIES.filter(([k]) => P.some(p => p.cat === k));
  const altres = P.filter(p => !CATEGORIES.some(([k]) => k === p.cat));
  document.getElementById("cats").innerHTML =
    `<button data-c="" class="${CAT ? "" : "on"}">${T.all}<small>${P.length}</small></button>` +
    `<button data-c="android" class="${CAT === "android" ? "on" : ""}">🤖 Android<small>${P.filter(teApk).length}</small></button>` +
    usades.map(([k, e]) => `<button data-c="${k}" class="${k === CAT ? "on" : ""}">${e} ${T["c_" + k]}<small>${P.filter(p => p.cat === k).length}</small></button>`).join("");
  document.querySelectorAll("#cats button").forEach(b => b.onclick = () => {
    CAT = b.dataset.c; history.replaceState(null, "", CAT ? "#" + CAT : location.pathname); llista();
    const c = document.getElementById("cats"); if (c.getBoundingClientRect().top < 80) window.scrollTo({ top: scrollY + document.getElementById("llista").getBoundingClientRect().top - 140 }) });
  const filt = p => CAT !== "android" || teApk(p);
  const grups = usades.filter(([k]) => !CAT || CAT === "android" || k === CAT)
    .map(([k, e]) => { const ps = P.filter(p => p.cat === k && filt(p));
      return ps.length ? `<h3 class="cath">${e} ${T["c_" + k]}</h3><div class="graella">` + ps.map(gir).join("") + `</div>` : "" });
  if (!CAT && altres.length) grups.push(`<div class="graella">` + altres.map(gir).join("") + `</div>`);
  document.getElementById("llista").innerHTML = grups.join("");
  document.querySelectorAll(".nprog").forEach(e => { e.textContent = P.length });
}

function render() {
  const T = TX[L];
  document.documentElement.lang = L;
  document.querySelectorAll("[data-t]").forEach(e => { e.innerHTML = T[e.dataset.t] || "" });
  document.getElementById("lang").innerHTML = Object.entries({ca:"Català",es:"Español",fr:"Français",en:"English"})
    .map(([k, n]) => `<button data-l="${k}" class="${k === L ? "on" : ""}">${n}</button>`).join("");
  document.querySelectorAll("#lang button").forEach(b => b.onclick = () => {
    L = b.dataset.l; try { localStorage.setItem("xoriguer_idioma", L) } catch (e) {}
    if (FIXA) { location.href = "/" + L + "/" + location.hash; return } render() });
  ["mail", "mail2"].forEach(id => { document.getElementById(id).href = "mailto:" + MAIL });
  document.getElementById("paypal").href = PAYPAL;
  llista();
}
window.addEventListener("hashchange", () => { if (/^#p-/.test(location.hash)) { obreHash(); return } const h = hashCat(); if (h || !location.hash) { CAT = h; llista() } });

// versions reals des del repo xoriguer-versions (si un no existeix encara, el producte surt igualment)
async function carregarVersions() {
  await Promise.all((window.PRODUCTES || []).filter(p => p.versio).map(async p => {
    try {
      const r = await fetch(VERSIONS + p.versio, { cache: "no-store" });
      if (r.ok) { const d = await r.json(); if (d && typeof d === "object") VER[p.id] = d }
    } catch (e) {}
  }));
  render();
  obreHash();
  carregarStats();
}
// estrelles i baixades: a part, perquè si api.xoriguer.dev està bloquejat la pàgina no s'esperi.
// Si l'API no respon en 5 s (o falla), es mostra la còpia horària de GitHub; si després respon, la substitueix.
async function carregarStats() {
  let viu = false, copiaFeta = false;
  const copia = async () => {
    if (viu || copiaFeta) return; copiaFeta = true;
    try {
      const d = await (await fetch(STATS_COPIA, { cache: "no-store" })).json();
      if (!viu && d && d.stats && typeof d.stats === "object") { STATS = d.stats; COPIA = true; mostraStats() }
    } catch (e) {}
  };
  const espera = setTimeout(copia, 5000);
  try {
    const r = await fetch(API + "/api/stats", { cache: "no-store", credentials: "include" });
    const d = r.ok ? await r.json() : null;
    if (d && typeof d === "object") { viu = true; clearTimeout(espera); STATS = d; COPIA = false; mostraStats(); return }
  } catch (e) {}
  clearTimeout(espera); copia();
}
function mostraStats() {
  AMB_API = true;
  llista();
  fxc.querySelectorAll("[data-aval]").forEach(c => { const p = (window.PRODUCTES || []).find(x => x.id === c.dataset.aval); if (p) c.outerHTML = aval(p) });
}

document.getElementById("share").onclick = async () => {
  const T = TX[L];
  if (navigator.share) { try { await navigator.share({ title: "Xoriguer", text: T.shareText, url: PAGE }); return } catch (e) { if (e && e.name === "AbortError") return } }
  try { await navigator.clipboard.writeText(T.shareText + " " + PAGE); const t = document.getElementById("toast"); t.textContent = T.copied; t.style.display = "block"; setTimeout(() => t.style.display = "none", 2000) }
  catch (e) { location.href = "https://wa.me/?text=" + encodeURIComponent(T.shareText + " " + PAGE) }
};
render();
carregarVersions();
// ---- estil Vidre: píndola que llisca, barra que s'encongeix, llum a les targetes ----
const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
function pindola(cont, sel) {
  const p = cont.querySelector(".pindola"), bs = [...cont.querySelectorAll(sel)].filter(b => b.dataset.v);
  const mou = b => { if (!b || !b.offsetWidth) return; p.style.width = b.offsetWidth + "px"; p.style.height = b.offsetHeight + "px"; p.style.top = b.offsetTop + "px"; p.style.transform = `translateX(${b.offsetLeft}px)` };
  const marca = v => { bs.forEach(b => b.classList.toggle("on", b.dataset.v === v)); mou(bs.find(b => b.dataset.v === v)) };
  bs.forEach(b => b.addEventListener("click", () => { marca(b.dataset.v); if (b.dataset.v === "ajuda") document.getElementById("ajuda").open = true }));
  addEventListener("resize", () => mou(cont.querySelector(sel + ".on")));
  requestAnimationFrame(() => mou(cont.querySelector(sel + ".on"))); setTimeout(() => mou(cont.querySelector(sel + ".on")), 500);
  return marca;
}
const marques = [pindola(document.getElementById("tabs"), ".tab"), pindola(document.getElementById("dock"), ".dt")];
// en fer scroll, la píndola va a la secció que es veu
const SECC = ["inici", "cats", "ajuda", "dona"];
let secc = "inici";
const barra = document.getElementById("barra");
addEventListener("scroll", () => {
  barra.classList.toggle("petita", scrollY > 40);
  let v = "inici";
  const llin = innerHeight * 0.35;
  if (document.getElementById("llista").getBoundingClientRect().top < llin) v = "cats";
  if (document.getElementById("dona").getBoundingClientRect().top < llin) v = "dona";
  if (document.getElementById("ajuda").getBoundingClientRect().top < llin) v = "ajuda";
  if (v !== secc) { secc = v; marques.forEach(m => m(v)) }
}, { passive: true });
// ---- fitxes que giren i fitxa sencera ----
const fxf = document.getElementById("fxf"), fxc = document.getElementById("fxc");
let fxTorna = null;
function obreFitxa(id) {
  const p = (window.PRODUCTES || []).find(x => x.id === id); if (!p) return;
  fxc.innerHTML = card(p).replace('class="card" id="p-', 'class="card" data-p="p-');
  fxc.querySelectorAll("[data-ajuda]").forEach(a => a.onclick = e => { e.preventDefault(); tancaFitxa();
    const d = document.getElementById(a.dataset.ajuda || "ajuda"); d.open = true; d.scrollIntoView({ behavior: calma ? "auto" : "smooth" }) });
  document.getElementById("fxx").setAttribute("aria-label", TX[L].tanca);
  fxTorna = document.activeElement; fxf.classList.add("obert");
  history.replaceState(null, "", "#p-" + id);
  setTimeout(() => document.getElementById("fxx").focus(), 60);
}
const vis = document.getElementById("vis"); let visP = null, visI = 0, visTorna = null;
function mostraCaptura() {
  const c = visP.captures[visI], t = (c.t || {})[L] || (c.t || {}).ca || "";
  vis.querySelector("img").src = capSrc(c); vis.querySelector("img").alt = t; vis.querySelector("p").textContent = `${t} · ${visI + 1}/${visP.captures.length}`;
}
function obreCaptura(id, i) {
  visP = (window.PRODUCTES || []).find(x => x.id === id); if (!visP) return; visI = i; mostraCaptura();
  const T = TX[L]; vis.querySelector(".vx").setAttribute("aria-label", T.tanca); vis.querySelector(".va").setAttribute("aria-label", T.ant); vis.querySelector(".vs").setAttribute("aria-label", T.seg);
  visTorna = document.activeElement; vis.classList.add("obert"); setTimeout(() => vis.querySelector(".vx").focus(), 60);
}
function tancaCaptura() { if (!vis.classList.contains("obert")) return false; vis.classList.remove("obert"); if (visTorna && visTorna.focus) visTorna.focus({ preventScroll: true }); return true }
const passaCaptura = d => { visI = (visI + d + visP.captures.length) % visP.captures.length; mostraCaptura() };
vis.querySelector(".vx").onclick = tancaCaptura;
vis.querySelector(".va").onclick = () => passaCaptura(-1);
vis.querySelector(".vs").onclick = () => passaCaptura(1);
vis.addEventListener("click", e => { if (e.target === vis || e.target.tagName === "IMG") tancaCaptura() });
addEventListener("keydown", e => { if (!vis.classList.contains("obert")) return;
  if (e.key === "ArrowLeft") passaCaptura(-1); else if (e.key === "ArrowRight") passaCaptura(1) });
fxc.addEventListener("click", async e => {
  const b = e.target.closest("[data-vot]"); if (!b) return;
  const caixa = b.closest("[data-aval]"), id = caixa.dataset.aval, n = +b.dataset.vot, T = TX[L];
  const msg = t => { const m = fxc.querySelector(`[data-aval="${id}"] .msg-av`); if (m) m.textContent = t };
  let r = {};
  try { r = await (await fetch(API + "/api/vota", { method: "POST", credentials: "include", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ p: id, n, d: idAparell() }) })).json() } catch (err) {}
  if (r.ok && !r.jo) { lsS("xv_" + id, n); STATS[id] = Object.assign({}, STATS[id], { e: r.e, v: r.v }) }
  if (r.ok) { const p = (window.PRODUCTES || []).find(x => x.id === id); caixa.outerHTML = aval(p); llista() }
  msg(r.jo ? T.jo : r.ok ? T.gracies : r.error === "massa" ? T.massa : T.errv);
});
fxc.addEventListener("click", e => { const b = e.target.closest("[data-cap]"); if (b) obreCaptura(b.dataset.cap, +b.dataset.i) });
function tancaFitxa() {
  if (!fxf.classList.contains("obert")) return;
  fxf.classList.remove("obert"); history.replaceState(null, "", CAT ? "#" + CAT : location.pathname);
  if (fxTorna && fxTorna.focus) fxTorna.focus({ preventScroll: true });
}
function obreHash() { const m = location.hash.match(/^#p-([\w-]+)/); if (m) obreFitxa(m[1]) }
document.getElementById("fxx").onclick = tancaFitxa;
fxf.addEventListener("click", e => { if (e.target === fxf) tancaFitxa() });
addEventListener("keydown", e => { if (e.key === "Escape" && !tancaCaptura()) tancaFitxa() });
const llistaEl = document.getElementById("llista");
llistaEl.addEventListener("click", e => {
  const g = e.target.closest(".gir"); if (!g) return;
  if (TACTIL && !g.classList.contains("girada")) { llistaEl.querySelectorAll(".girada").forEach(x => x.classList.remove("girada")); g.classList.add("girada"); return }
  obreFitxa(g.dataset.id);
});
// botons de l'inici
document.getElementById("bApk").onclick = e => { e.preventDefault(); CAT = "android"; history.replaceState(null, "", "#android"); llista();
  scrollTo({ top: scrollY + llistaEl.getBoundingClientRect().top - 150, behavior: calma ? "auto" : "smooth" }) };
document.getElementById("bProg").onclick = e => { e.preventDefault(); scrollTo({ top: scrollY + document.getElementById("cats").getBoundingClientRect().top - 90, behavior: calma ? "auto" : "smooth" }) };
// xifres que compten
document.querySelectorAll(".xifra [data-n]").forEach(b => {
  const n = b.dataset.n === "prog" ? (window.PRODUCTES || []).length : +b.dataset.n; let t0 = null;
  if (calma) { b.textContent = n; return }
  const pas = t => { t0 = t0 || t; const k = Math.min(1, (t - t0) / 1200); b.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(pas) };
  requestAnimationFrame(pas);
});
