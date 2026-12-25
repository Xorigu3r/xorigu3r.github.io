// Guia d'ús en 4 llengües (HTML per llengua; no passa per traduccions.js).
export const GUIA = {
  ca: [
    ['Com funciona', `<ol>
      <li><b>Inicia la sessió</b> amb el teu Hotmail / Outlook.com. Microsoft et demanarà si dones permís a l'app per llegir el correu i enviar-ne. L'app no veu mai la contrasenya.</li>
      <li><b>Tria les dates</b> (o un botó ràpid: mes passat, trimestre passat…) i toca <b>Cerca factures</b>.</li>
      <li><b>Revisa-les</b>: les que segur que són factures ja surten marcades. Mira també <i>Dubtoses</i> i <i>Amb enllaç</i>.</li>
      <li>Toca <b>Envia al gestor</b>. La primera vegada escriu-hi el seu correu; després ja el recorda.</li></ol>`],
    ['Com sap què és una factura', `<p>Llegeix l'interior de cada PDF i hi busca paraules com <i>factura, IVA, total, NIF, número de factura</i> (també en castellà, francès i anglès), a més de l'assumpte del correu i el nom del fitxer. Així troba factures amb noms estranys (<i>doc_8472.pdf</i>) i deixa de banda catàlegs, entrades, bitllets o pressupostos.</p>
      <ul><li><b>Factures</b>: segur que ho són. Ja van marcades.</li>
      <li><b>Dubtoses</b>: potser sí. Obre-les (toca la icona PDF) i marca les bones.</li>
      <li><b>Amb enllaç</b>: correus que diuen «ja tens la factura disponible» però no porten el PDF. Obre el correu, baixa la factura de la web de l'empresa i afegeix-la amb <b>Ja la tinc</b>.</li>
      <li><b>Altres PDF</b>: no semblen factures.</li></ul>
      <p>Al menú <b>⋯</b> de cada factura pots dir que un remitent <b>sempre</b> envia factures, o que no vols <b>res</b> d'ell.</p>`],
    ['Les dades de cada factura', `<p>L'app intenta treure'n la data, l'emissor, el NIF, el número i els imports (base, IVA i total). Si alguna cosa no està bé, toca el <b>llapis</b> i corregeix-la: surt al full resum i al nom del fitxer. Si canvies el nom de l'emissor, el pot recordar per a la propera vegada.</p>
      <p>Les etiquetes avisen de coses importants: <i>Repetida</i> (el mateix PDF ha arribat dues vegades), <i>Ja enviada abans</i>, <i>Amb contrasenya</i> (el gestor no la podrà obrir si no li dius la contrasenya) o <i>Escanejada</i>.</p>`],
    ['Enviar al gestor', `<ul><li>Si les factures pesen poc, van com a <b>PDF adjunts</b>. Si passen de la mida que diguis a Opcions (8 MB de sèrie), van dins d'un <b>ZIP</b>. Si el ZIP no cap en un correu, se'n fan uns quants (correu 1 de 2, 2 de 2…).</li>
      <li>S'hi afegeix un <b>full resum en Excel</b> amb totes les factures i la suma (es pot canviar per CSV o treure).</li>
      <li>El <b>text del correu</b> es pot canviar al moment o a Opcions. Les paraules entre claus s'omplen soles: <code>{periode}</code>, <code>{nombre}</code>, <code>{total}</code>, <code>{llista}</code>, <code>{gestor}</code>, <code>{nom}</code>, <code>{data}</code>.</li>
      <li>El correu surt del teu compte: en tindràs una còpia a <i>Elements enviats</i>.</li></ul>`],
    ['Altres coses que pots fer', `<ul><li><b>Desa</b>: guarda els PDF (amb els noms ordenats) i el resum a l'aparell, a <i>Documents/Xoriguer Factures</i>.</li>
      <li><b>Afegeix PDF</b>: una factura que tinguis a l'aparell.</li>
      <li><b>Tiquet</b>: fes fotos d'un tiquet de paper i es converteix en PDF.</li>
      <li><b>Des de l'últim enviament</b>: continua just on ho vas deixar la darrera vegada.</li>
      <li><b>Recordatori</b>: uns dies abans del 20 d'abril, 20 de juliol, 20 d'octubre i 30 de gener t'avisa que toca enviar les factures del trimestre.</li>
      <li><b>Enviaments fets</b> (icona del rellotge): què has enviat, quan i a qui.</li></ul>`],
    ['Privadesa', `<p>L'app parla directament amb Microsoft: el correu i les factures no passen per cap altre servidor. Les factures només es guarden al teu aparell. Pots tancar la sessió quan vulguis i retirar el permís a <i>account.live.com › Privadesa › Aplicacions i serveis</i>.</p>
      <p>Per provar-la sense compte, toca <b>Prova-ho amb dades d'exemple</b>: tot és inventat i no s'envia res.</p>`],
  ],
  es: [
    ['Cómo funciona', `<ol>
      <li><b>Inicia sesión</b> con tu Hotmail / Outlook.com. Microsoft te preguntará si das permiso a la app para leer el correo y enviar correos. La app nunca ve la contraseña.</li>
      <li><b>Elige las fechas</b> (o un botón rápido: mes pasado, trimestre pasado…) y pulsa <b>Buscar facturas</b>.</li>
      <li><b>Revísalas</b>: las que seguro son facturas ya salen marcadas. Mira también <i>Dudosas</i> y <i>Con enlace</i>.</li>
      <li>Pulsa <b>Enviar al gestor</b>. La primera vez escribe su correo; después ya lo recuerda.</li></ol>`],
    ['Cómo sabe qué es una factura', `<p>Lee el interior de cada PDF y busca palabras como <i>factura, IVA, total, NIF, número de factura</i> (también en catalán, francés e inglés), además del asunto del correo y el nombre del archivo. Así encuentra facturas con nombres raros (<i>doc_8472.pdf</i>) y deja de lado catálogos, entradas, billetes o presupuestos.</p>
      <ul><li><b>Facturas</b>: seguro que lo son. Ya van marcadas.</li>
      <li><b>Dudosas</b>: quizás sí. Ábrelas (toca el icono PDF) y marca las buenas.</li>
      <li><b>Con enlace</b>: correos que dicen «ya tienes tu factura disponible» pero no llevan el PDF. Abre el correo, descarga la factura de la web de la empresa y añádela con <b>Ya la tengo</b>.</li>
      <li><b>Otros PDF</b>: no parecen facturas.</li></ul>
      <p>En el menú <b>⋯</b> de cada factura puedes indicar que un remitente <b>siempre</b> envía facturas, o que no quieres <b>nada</b> suyo.</p>`],
    ['Los datos de cada factura', `<p>La app intenta sacar la fecha, el emisor, el NIF, el número y los importes (base, IVA y total). Si algo no está bien, pulsa el <b>lápiz</b> y corrígelo: sale en la hoja resumen y en el nombre del archivo. Si cambias el nombre del emisor, puede recordarlo para la próxima vez.</p>
      <p>Las etiquetas avisan de cosas importantes: <i>Repetida</i> (el mismo PDF ha llegado dos veces), <i>Ya enviada antes</i>, <i>Con contraseña</i> (el gestor no podrá abrirla si no le dices la contraseña) o <i>Escaneada</i>.</p>`],
    ['Enviar al gestor', `<ul><li>Si las facturas pesan poco, van como <b>PDF adjuntos</b>. Si pasan del tamaño que indiques en Opciones (8 MB por defecto), van dentro de un <b>ZIP</b>. Si el ZIP no cabe en un correo, se hacen varios (correo 1 de 2, 2 de 2…).</li>
      <li>Se añade una <b>hoja resumen en Excel</b> con todas las facturas y la suma (se puede cambiar por CSV o quitar).</li>
      <li>El <b>texto del correo</b> se puede cambiar en el momento o en Opciones. Las palabras entre llaves se rellenan solas: <code>{periode}</code>, <code>{nombre}</code>, <code>{total}</code>, <code>{llista}</code>, <code>{gestor}</code>, <code>{nom}</code>, <code>{data}</code>.</li>
      <li>El correo sale de tu cuenta: tendrás una copia en <i>Elementos enviados</i>.</li></ul>`],
    ['Otras cosas que puedes hacer', `<ul><li><b>Guardar</b>: guarda los PDF (con nombres ordenados) y el resumen en el dispositivo, en <i>Documents/Xoriguer Factures</i>.</li>
      <li><b>Añadir PDF</b>: una factura que tengas en el dispositivo.</li>
      <li><b>Tique</b>: haz fotos de un tique de papel y se convierte en PDF.</li>
      <li><b>Desde el último envío</b>: continúa justo donde lo dejaste la última vez.</li>
      <li><b>Recordatorio</b>: unos días antes del 20 de abril, 20 de julio, 20 de octubre y 30 de enero te avisa de que toca enviar las facturas del trimestre.</li>
      <li><b>Envíos realizados</b> (icono del reloj): qué has enviado, cuándo y a quién.</li></ul>`],
    ['Privacidad', `<p>La app habla directamente con Microsoft: el correo y las facturas no pasan por ningún otro servidor. Las facturas solo se guardan en tu dispositivo. Puedes cerrar sesión cuando quieras y retirar el permiso en <i>account.live.com › Privacidad › Aplicaciones y servicios</i>.</p>
      <p>Para probarla sin cuenta, pulsa <b>Pruébalo con datos de ejemplo</b>: todo es inventado y no se envía nada.</p>`],
  ],
  fr: [
    ['Comment ça marche', `<ol>
      <li><b>Connectez-vous</b> avec votre Hotmail / Outlook.com. Microsoft vous demandera d'autoriser l'app à lire vos e-mails et à en envoyer. L'app ne voit jamais le mot de passe.</li>
      <li><b>Choisissez les dates</b> (ou un bouton rapide : mois dernier, trimestre dernier…) et touchez <b>Chercher les factures</b>.</li>
      <li><b>Vérifiez-les</b> : les factures certaines sont déjà cochées. Regardez aussi <i>Douteuses</i> et <i>Avec lien</i>.</li>
      <li>Touchez <b>Envoyer au comptable</b>. La première fois, saisissez son adresse ; ensuite elle est mémorisée.</li></ol>`],
    ['Comment elle reconnaît une facture', `<p>Elle lit l'intérieur de chaque PDF et y cherche des mots comme <i>facture, TVA, total, numéro de facture</i> (aussi en catalan, espagnol et anglais), ainsi que l'objet de l'e-mail et le nom du fichier. Elle trouve ainsi des factures aux noms bizarres (<i>doc_8472.pdf</i>) et écarte catalogues, billets ou devis.</p>
      <ul><li><b>Factures</b> : certaines. Déjà cochées.</li>
      <li><b>Douteuses</b> : peut-être. Ouvrez-les (touchez l'icône PDF) et cochez les bonnes.</li>
      <li><b>Avec lien</b> : e-mails qui disent « votre facture est disponible » sans PDF joint. Ouvrez l'e-mail, téléchargez la facture sur le site et ajoutez-la avec <b>Je l'ai</b>.</li>
      <li><b>Autres PDF</b> : ne ressemblent pas à des factures.</li></ul>
      <p>Dans le menu <b>⋯</b> de chaque facture, vous pouvez indiquer qu'un expéditeur envoie <b>toujours</b> des factures, ou que vous ne voulez <b>rien</b> de lui.</p>`],
    ['Les données de chaque facture', `<p>L'app essaie d'en extraire la date, l'émetteur, le numéro fiscal, le numéro et les montants (HT, TVA et TTC). Si quelque chose est faux, touchez le <b>crayon</b> pour corriger : cela apparaît dans le récapitulatif et dans le nom du fichier.</p>
      <p>Les étiquettes signalent : <i>En double</i>, <i>Déjà envoyée</i>, <i>Avec mot de passe</i> (le comptable ne pourra pas l'ouvrir sans le mot de passe) ou <i>Scannée</i>.</p>`],
    ['Envoyer au comptable', `<ul><li>Si les factures sont légères, elles partent en <b>PDF joints</b>. Au-delà de la taille choisie dans Options (8 Mo par défaut), elles partent dans un <b>ZIP</b>. Si le ZIP ne tient pas dans un e-mail, il y en a plusieurs (e-mail 1 sur 2, 2 sur 2…).</li>
      <li>Un <b>récapitulatif Excel</b> avec toutes les factures et le total est ajouté (ou CSV, ou rien).</li>
      <li>Le <b>texte de l'e-mail</b> se modifie sur le moment ou dans Options. Les mots entre accolades se remplissent seuls : <code>{periode}</code>, <code>{nombre}</code>, <code>{total}</code>, <code>{llista}</code>, <code>{gestor}</code>, <code>{nom}</code>, <code>{data}</code>.</li>
      <li>L'e-mail part de votre compte : vous en aurez une copie dans <i>Éléments envoyés</i>.</li></ul>`],
    ['Autres possibilités', `<ul><li><b>Enregistrer</b> : garde les PDF (bien nommés) et le récapitulatif dans <i>Documents/Xoriguer Factures</i>.</li>
      <li><b>Ajouter un PDF</b> : une facture déjà sur l'appareil.</li>
      <li><b>Ticket</b> : photographiez un ticket papier, il devient un PDF.</li>
      <li><b>Depuis le dernier envoi</b> : reprend là où vous vous étiez arrêté.</li>
      <li><b>Rappel</b> : quelques jours avant chaque échéance trimestrielle, l'app vous prévient.</li>
      <li><b>Envois effectués</b> (icône horloge) : quoi, quand et à qui.</li></ul>`],
    ['Confidentialité', `<p>L'app parle directement à Microsoft : vos e-mails et factures ne passent par aucun autre serveur. Les factures restent sur votre appareil. Vous pouvez vous déconnecter et retirer l'autorisation sur <i>account.live.com › Confidentialité › Applications et services</i>.</p>
      <p>Pour l'essayer sans compte, touchez <b>Essayer avec des données d'exemple</b> : tout est inventé et rien n'est envoyé.</p>`],
  ],
  en: [
    ['How it works', `<ol>
      <li><b>Sign in</b> with your Hotmail / Outlook.com. Microsoft will ask whether you allow the app to read your mail and send mail. The app never sees your password.</li>
      <li><b>Pick the dates</b> (or a quick button: last month, last quarter…) and tap <b>Find invoices</b>.</li>
      <li><b>Review them</b>: the ones that are clearly invoices are already ticked. Also check <i>Unsure</i> and <i>With link</i>.</li>
      <li>Tap <b>Send to accountant</b>. The first time, type their address; after that it is remembered.</li></ol>`],
    ['How it recognises an invoice', `<p>It reads inside every PDF looking for words like <i>invoice, VAT, total, invoice number</i> (also in Catalan, Spanish and French), plus the e-mail subject and the file name. So it finds invoices with odd names (<i>doc_8472.pdf</i>) and skips catalogues, tickets or quotes.</p>
      <ul><li><b>Invoices</b>: definitely invoices. Already ticked.</li>
      <li><b>Unsure</b>: maybe. Open them (tap the PDF icon) and tick the good ones.</li>
      <li><b>With link</b>: e-mails saying “your invoice is available” with no PDF. Open the e-mail, download the invoice from the company's website and add it with <b>I have it</b>.</li>
      <li><b>Other PDFs</b>: don't look like invoices.</li></ul>
      <p>In each invoice's <b>⋯</b> menu you can say a sender <b>always</b> sends invoices, or that you want <b>nothing</b> from them.</p>`],
    ['Each invoice\'s details', `<p>The app tries to read the date, issuer, tax ID, number and amounts (net, VAT and total). If something is wrong, tap the <b>pencil</b> to fix it: it goes into the summary sheet and the file name.</p>
      <p>Labels warn you about: <i>Duplicate</i>, <i>Already sent</i>, <i>Password-protected</i> (your accountant can't open it without the password) or <i>Scanned</i>.</p>`],
    ['Sending to your accountant', `<ul><li>Small sets go as <b>PDF attachments</b>. Above the size set in Options (8 MB by default) they go inside a <b>ZIP</b>. If the ZIP doesn't fit in one e-mail, several are sent (e-mail 1 of 2, 2 of 2…).</li>
      <li>An <b>Excel summary</b> with every invoice and the total is attached (or CSV, or none).</li>
      <li>The <b>e-mail text</b> can be edited there and then or in Options. Words in braces fill themselves in: <code>{periode}</code>, <code>{nombre}</code>, <code>{total}</code>, <code>{llista}</code>, <code>{gestor}</code>, <code>{nom}</code>, <code>{data}</code>.</li>
      <li>The e-mail is sent from your account: you'll have a copy in <i>Sent Items</i>.</li></ul>`],
    ['Other things you can do', `<ul><li><b>Save</b>: stores the PDFs (neatly named) and the summary in <i>Documents/Xoriguer Factures</i>.</li>
      <li><b>Add PDF</b>: an invoice you already have on the device.</li>
      <li><b>Receipt</b>: take photos of a paper receipt and it becomes a PDF.</li>
      <li><b>Since last sending</b>: carries on where you left off.</li>
      <li><b>Reminder</b>: a few days before each quarterly deadline the app reminds you.</li>
      <li><b>Sent so far</b> (clock icon): what, when and to whom.</li></ul>`],
    ['Privacy', `<p>The app talks directly to Microsoft: your mail and invoices go through no other server. Invoices are only stored on your device. You can sign out any time and remove the permission at <i>account.live.com › Privacy › Apps and services</i>.</p>
      <p>To try it without an account, tap <b>Try it with sample data</b>: everything is made up and nothing is sent.</p>`],
  ],
};
