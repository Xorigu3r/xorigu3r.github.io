// Guia d'ús en 4 llengües (HTML per llengua: no passa per traduccions.js).
export const GUIA = {
  ca: [
    ['Per començar', `<ol><li>Pestanya <b>Emissors</b>: posa les teves dades (nom, NIF, adreça, IBAN, logo i color). És el que surt a dalt de cada factura.</li>
      <li>Pestanya <b>Productes</b>: afegeix el que vens sovint amb una referència curta (p. ex. <i>EV</i>) i el preu sense IVA. El preu amb IVA es calcula sol.</li>
      <li>Els <b>clients</b> es poden crear des de la mateixa factura.</li>
      <li>Si venies de l'app antiga: <b>Opcions → Importa de l'app antiga</b> (clients, productes, factures i el número per on anaves).</li></ol>`],
    ['Fer una factura en 20 segons', `<ol><li><b>Nova factura</b> (o <kbd>Ctrl</kbd>+<kbd>N</kbd>).</li>
      <li>Escriu dues lletres del client i prem <kbd>Retorn</kbd>.</li>
      <li>Escriu la referència del producte, la quantitat al quadret del costat i <kbd>Retorn</kbd>. Repeteix per a cada producte (si el tornes a posar, se suma).</li>
      <li>Res al catàleg? Escriu el text i tria <b>Línia lliure</b>. Pots canviar qualsevol preu, quantitat, descompte o IVA directament a la línia.</li>
      <li><b>Emet la factura</b> (<kbd>Ctrl</kbd>+<kbd>Retorn</kbd>): rep el número següent i es fa el PDF. A Windows es desa sol a <i>Documents\\Xoriguer Facturació\\Factures</i>.</li></ol>
      <p>Mentre és un <b>esborrany</b> no té número: la numeració no deixa mai forats. <kbd>Ctrl</kbd>+<kbd>S</kbd> desa, <kbd>Ctrl</kbd>+<kbd>P</kbd> vista prèvia.</p>`],
    ['Numeració', `<p>Per defecte <b>2026/0001</b>, <b>2026/0002</b>… i cada any torna a començar. Es pot canviar a <b>Emissors</b> (p. ex. <i>F{any}-{num}</i>) i també el pròxim número, per continuar el d'un altre programa. Els pressupostos (P2026/…) i les rectificatives (R2026/…) tenen la seva pròpia sèrie.</p>`],
    ['IVA, descomptes i IRPF', `<p>Cada línia té el seu IVA (21, 10, 4 o 0 %) i un descompte opcional. La factura mostra l'IVA desglossat per tipus. Si ets professional i el client és una empresa, posa la <b>retenció d'IRPF</b> (15 % o 7 %) a l'emissor o al client i ja sortirà sola.</p>`],
    ['Cobraments', `<p>Les factures emeses surten com a <b>Pendent de cobrar</b>; quan passa la data de venciment, com a <b>Vençuda</b>. Al menú ⋮ de cada factura: <b>Marca com a cobrada</b>. A l'Inici veus què tens pendent.</p>`],
    ['Corregir una factura', `<p>Una factura emesa no s'hauria de canviar: es fa una <b>rectificativa</b> (menú ⋮ → Fes una rectificativa), que ja es prepara amb les mateixes línies en negatiu perquè només hagis de deixar la diferència. Si és un error que encara no ha vist ningú, també hi ha <b>Corregeix igualment</b>. Si vols anul·lar-la, <b>Anul·la</b> la conserva (sense forats a la numeració).</p>`],
    ['Pressupostos', `<p><b>Nou pressupost</b> funciona igual. Quan l'accepten: menú ⋮ → <b>Converteix en factura</b>.</p>`],
    ['Enviar per correu', `<p><b>Windows</b>: a <b>Opcions → Correu</b>, amb Hotmail/Outlook només cal <b>Iniciar la sessió amb Microsoft</b>; amb Gmail o un altre, posa les dades SMTP (Gmail demana una <i>contrasenya d'aplicació</i>). S'enviarà directament amb el PDF adjunt.<br>
      <b>Android</b>: s'obre el menú de compartir i tries Gmail, Outlook o WhatsApp; el PDF ja hi va.<br>El text del correu es pot canviar a Opcions.</p>`],
    ['Per al gestor', `<p>A l'<b>Inici</b> tens l'<b>IVA del trimestre</b> (base i quota de cada tipus) per al model 303. A <b>Documents</b>, tria el període i fes <b>Excel per al gestor</b> (llibre de factures emeses) o <b>Tots els PDF</b>.</p>`],
    ['Còpies de seguretat', `<p>Les dades són només en aquest aparell. A Windows se'n fa una còpia automàtica a <i>Documents\\Xoriguer Facturació\\Còpies de seguretat</i> cada dia que treballes. Igualment, de tant en tant fes <b>Opcions → Fes una còpia de seguretat</b> i guarda-la en un llapis o al núvol.</p>`],
    ['Factures de l\'app antiga', `<p><b>Opcions → Importa de l'app antiga</b> passa clients, productes, factures i el número per on anaves. Després tria els <b>PDF</b> de les factures antigues: se'n llegeixen totes les línies i es guarda el PDF original amb cada factura (al menú ⋮: <i>Mira el PDF original</i>).</p>`],
    ['Factures recurrents i recordatoris', `<p>Menú ⋮ d'una factura → <b>Repeteix-la cada mes, trimestre o any</b>: quan arribi el dia, l'app en prepara un esborrany sol. Les factures <b>vençudes</b> surten a l'Inici amb el botó <b>Recorda-ho</b>, que envia al client un recordatori amb la factura adjunta.</p>`],
    ['VeriFactu', `<p>Quan sigui obligatori: <b>Emissors → VeriFactu → Activa</b> i, a <b>Opcions → VeriFactu</b>, tria el certificat digital (.p12/.pfx) i la contrasenya. Cada factura emesa es registrarà encadenada, portarà el QR «VERI*FACTU» i s'enviarà sola a l'AEAT. Prova-ho primer amb l'entorn <i>Proves</i>. Si no hi ha connexió, es torna a provar després.</p>`],
  ],
  es: [
    ['Para empezar', `<ol><li>Pestaña <b>Emisores</b>: pon tus datos (nombre, NIF, dirección, IBAN, logo y color). Es lo que sale arriba de cada factura.</li>
      <li>Pestaña <b>Productos</b>: añade lo que vendes a menudo con una referencia corta (p. ej. <i>EV</i>) y el precio sin IVA. El precio con IVA se calcula solo.</li>
      <li>Los <b>clientes</b> se pueden crear desde la propia factura.</li>
      <li>Si venías de la app antigua: <b>Opciones → Importar de la app antigua</b> (clientes, productos, facturas y el número por donde ibas).</li></ol>`],
    ['Hacer una factura en 20 segundos', `<ol><li><b>Nueva factura</b> (o <kbd>Ctrl</kbd>+<kbd>N</kbd>).</li>
      <li>Escribe dos letras del cliente y pulsa <kbd>Intro</kbd>.</li>
      <li>Escribe la referencia del producto, la cantidad en el recuadro de al lado e <kbd>Intro</kbd>. Repite para cada producto (si lo vuelves a poner, se suma).</li>
      <li>¿No está en el catálogo? Escribe el texto y elige <b>Línea libre</b>. Puedes cambiar cualquier precio, cantidad, descuento o IVA directamente en la línea.</li>
      <li><b>Emitir la factura</b> (<kbd>Ctrl</kbd>+<kbd>Intro</kbd>): recibe el número siguiente y se crea el PDF. En Windows se guarda solo en <i>Documentos\\Xoriguer Facturació\\Facturas</i>.</li></ol>
      <p>Mientras es un <b>borrador</b> no tiene número: la numeración nunca deja huecos. <kbd>Ctrl</kbd>+<kbd>S</kbd> guarda, <kbd>Ctrl</kbd>+<kbd>P</kbd> vista previa.</p>`],
    ['Numeración', `<p>Por defecto <b>2026/0001</b>, <b>2026/0002</b>… y cada año vuelve a empezar. Se puede cambiar en <b>Emisores</b> (p. ej. <i>F{any}-{num}</i>) y también el próximo número, para continuar el de otro programa. Los presupuestos (P2026/…) y las rectificativas (R2026/…) tienen su propia serie.</p>`],
    ['IVA, descuentos e IRPF', `<p>Cada línea tiene su IVA (21, 10, 4 o 0 %) y un descuento opcional. La factura muestra el IVA desglosado por tipo. Si eres profesional y el cliente es una empresa, pon la <b>retención de IRPF</b> (15 % o 7 %) en el emisor o en el cliente y saldrá sola.</p>`],
    ['Cobros', `<p>Las facturas emitidas salen como <b>Pendiente de cobro</b>; cuando pasa la fecha de vencimiento, como <b>Vencida</b>. En el menú ⋮ de cada factura: <b>Marcar como cobrada</b>. En Inicio ves lo que tienes pendiente.</p>`],
    ['Corregir una factura', `<p>Una factura emitida no se debería cambiar: se hace una <b>rectificativa</b> (menú ⋮ → Hacer una rectificativa), que ya se prepara con las mismas líneas en negativo para que solo dejes la diferencia. Si es un error que aún no ha visto nadie, también está <b>Corregir igualmente</b>. Para anularla, <b>Anular</b> la conserva (sin huecos en la numeración).</p>`],
    ['Presupuestos', `<p><b>Nuevo presupuesto</b> funciona igual. Cuando lo aceptan: menú ⋮ → <b>Convertir en factura</b>.</p>`],
    ['Enviar por correo', `<p><b>Windows</b>: en <b>Opciones → Correo</b> pon tu cuenta y se enviará directamente con el PDF adjunto. Con Gmail hace falta una <i>contraseña de aplicación</i> (Cuenta de Google → Seguridad → Verificación en dos pasos → Contraseñas de aplicaciones).<br>
      <b>Android</b>: se abre el menú de compartir y eliges Gmail, Outlook o WhatsApp; el PDF ya va adjunto.<br>El texto del correo se puede cambiar en Opciones.</p>`],
    ['Para el gestor', `<p>En <b>Inicio</b> tienes el <b>IVA del trimestre</b> (base y cuota de cada tipo) para el modelo 303. En <b>Documentos</b>, elige el período y haz <b>Excel para el gestor</b> (libro de facturas emitidas) o <b>Todos los PDF</b>.</p>`],
    ['Copias de seguridad', `<p>Los datos están solo en este dispositivo. En Windows se hace una copia automática en <i>Documentos\\Xoriguer Facturació\\Còpies de seguretat</i> cada día que trabajas. Aun así, de vez en cuando haz <b>Opciones → Hacer una copia de seguridad</b> y guárdala en un lápiz o en la nube.</p>`],
    ['Facturas de la app antigua', `<p><b>Opciones → Importar de la app antigua</b> pasa clientes, productos, facturas y el número por donde ibas. Después elige los <b>PDF</b> de las facturas antiguas: se leen todas sus líneas y se guarda el PDF original con cada factura (menú ⋮: <i>Ver el PDF original</i>).</p>`],
    ['Facturas recurrentes y recordatorios', `<p>Menú ⋮ de una factura → <b>Repetirla cada mes, trimestre o año</b>: cuando llegue el día, la app prepara un borrador sola. Las facturas <b>vencidas</b> salen en Inicio con el botón <b>Recordar</b>, que envía al cliente un recordatorio con la factura adjunta.</p>`],
    ['VeriFactu', `<p>Cuando sea obligatorio: <b>Emisores → VeriFactu → Activar</b> y, en <b>Opciones → VeriFactu</b>, elige el certificado digital (.p12/.pfx) y la contraseña. Cada factura emitida se registrará encadenada, llevará el QR «VERI*FACTU» y se enviará sola a la AEAT. Pruébalo primero con el entorno de <i>Pruebas</i>.</p>`],
  ],
  fr: [
    ['Pour commencer', `<ol><li>Onglet <b>Émetteurs</b> : saisissez vos coordonnées (nom, n° d’identification, adresse, IBAN, logo et couleur). C’est ce qui apparaît en haut de chaque facture.</li>
      <li>Onglet <b>Produits</b> : ajoutez ce que vous vendez souvent avec une référence courte (p. ex. <i>EV</i>) et le prix HT. Le prix TTC se calcule tout seul.</li>
      <li>Les <b>clients</b> peuvent être créés depuis la facture elle-même.</li>
      <li>Si vous utilisiez l’ancienne app : <b>Options → Importer depuis l’ancienne app</b> (clients, produits, factures et numéro en cours).</li></ol>`],
    ['Une facture en 20 secondes', `<ol><li><b>Nouvelle facture</b> (ou <kbd>Ctrl</kbd>+<kbd>N</kbd>).</li>
      <li>Tapez deux lettres du client et appuyez sur <kbd>Entrée</kbd>.</li>
      <li>Tapez la référence du produit, la quantité dans la case à côté et <kbd>Entrée</kbd>. Recommencez pour chaque produit (s’il est déjà là, la quantité s’additionne).</li>
      <li>Pas dans le catalogue ? Tapez le texte et choisissez <b>Ligne libre</b>. Prix, quantité, remise et TVA se modifient directement sur la ligne.</li>
      <li><b>Émettre la facture</b> (<kbd>Ctrl</kbd>+<kbd>Entrée</kbd>) : elle reçoit le numéro suivant et le PDF est créé. Sous Windows, il est enregistré dans <i>Documents\\Xoriguer Facturació</i>.</li></ol>
      <p>Tant que c’est un <b>brouillon</b>, elle n’a pas de numéro : la numérotation ne laisse jamais de trous. <kbd>Ctrl</kbd>+<kbd>S</kbd> enregistre, <kbd>Ctrl</kbd>+<kbd>P</kbd> aperçu.</p>`],
    ['Numérotation', `<p>Par défaut <b>2026/0001</b>, <b>2026/0002</b>… et chaque année elle recommence. Modifiable dans <b>Émetteurs</b> (p. ex. <i>F{any}-{num}</i>), ainsi que le prochain numéro. Les devis (P2026/…) et les factures rectificatives (R2026/…) ont leur propre série.</p>`],
    ['TVA, remises et IRPF', `<p>Chaque ligne a sa TVA (21, 10, 4 ou 0 %) et une remise facultative. La facture détaille la TVA par taux. La <b>retenue IRPF</b> (Espagne) se règle dans l’émetteur ou le client.</p>`],
    ['Encaissements', `<p>Les factures émises apparaissent comme <b>À encaisser</b> ; après l’échéance, comme <b>Échue</b>. Menu ⋮ de chaque facture : <b>Marquer comme encaissée</b>. L’accueil montre ce qui reste à encaisser.</p>`],
    ['Corriger une facture', `<p>Une facture émise ne devrait pas être modifiée : on fait une <b>facture rectificative</b> (menu ⋮), préparée avec les mêmes lignes en négatif. Si personne n’a encore vu l’erreur, il y a aussi <b>Corriger quand même</b>. <b>Annuler</b> la conserve sans trou dans la numérotation.</p>`],
    ['Devis', `<p><b>Nouveau devis</b> fonctionne pareil. Une fois accepté : menu ⋮ → <b>Convertir en facture</b>.</p>`],
    ['Envoyer par e-mail', `<p><b>Windows</b> : dans <b>Options → E-mail</b>, saisissez votre compte et la facture part directement avec le PDF. Gmail demande un <i>mot de passe d’application</i>.<br>
      <b>Android</b> : le menu de partage s’ouvre ; choisissez Gmail, Outlook ou WhatsApp, le PDF est déjà joint.<br>Le texte de l’e-mail se modifie dans Options.</p>`],
    ['Pour le comptable', `<p>L’<b>Accueil</b> affiche la <b>TVA du trimestre</b> (base et montant par taux). Dans <b>Documents</b>, choisissez la période et faites <b>Excel pour le comptable</b> ou <b>Tous les PDF</b>.</p>`],
    ['Sauvegardes', `<p>Les données sont uniquement sur cet appareil. Sous Windows, une copie automatique est faite chaque jour de travail dans <i>Documents\\Xoriguer Facturació</i>. Faites quand même de temps en temps <b>Options → Faire une sauvegarde</b>.</p>`],
    ['Factures de l’ancienne app', `<p><b>Options → Importer depuis l’ancienne app</b> récupère clients, produits, factures et numéro en cours. Choisissez ensuite les <b>PDF</b> des anciennes factures : toutes leurs lignes sont lues et le PDF d’origine est gardé avec chaque facture.</p>`],
    ['Factures récurrentes et rappels', `<p>Menu ⋮ d’une facture → <b>La répéter chaque mois, trimestre ou année</b> : le jour venu, l’app prépare un brouillon. Les factures <b>échues</b> apparaissent à l’accueil avec le bouton <b>Relancer</b>.</p>`],
    ['VeriFactu', `<p>Quand ce sera obligatoire : <b>Émetteurs → VeriFactu → Activer</b>, puis dans <b>Options → VeriFactu</b> choisissez le certificat numérique (.p12/.pfx). Chaque facture émise sera enregistrée, portera le QR « VERI*FACTU » et sera envoyée à l’AEAT. Essayez d’abord l’environnement de <i>Tests</i>.</p>`],
  ],
  en: [
    ['Getting started', `<ol><li><b>Issuers</b> tab: enter your details (name, tax ID, address, IBAN, logo and colour). This is what appears at the top of every invoice.</li>
      <li><b>Products</b> tab: add what you sell often with a short reference (e.g. <i>EV</i>) and the price before VAT. The price with VAT is calculated for you.</li>
      <li><b>Customers</b> can be created from the invoice itself.</li>
      <li>Coming from the old app? <b>Options → Import from the old app</b> (customers, products, invoices and the number you were at).</li></ol>`],
    ['An invoice in 20 seconds', `<ol><li><b>New invoice</b> (or <kbd>Ctrl</kbd>+<kbd>N</kbd>).</li>
      <li>Type two letters of the customer and press <kbd>Enter</kbd>.</li>
      <li>Type the product reference, the quantity in the box next to it and <kbd>Enter</kbd>. Repeat for each product (adding it again adds up the quantity).</li>
      <li>Not in the catalogue? Type the text and choose <b>Free line</b>. Price, quantity, discount and VAT can be changed right on the line.</li>
      <li><b>Issue the invoice</b> (<kbd>Ctrl</kbd>+<kbd>Enter</kbd>): it gets the next number and the PDF is made. On Windows it is saved in <i>Documents\\Xoriguer Facturació</i>.</li></ol>
      <p>While it is a <b>draft</b> it has no number: numbering never leaves gaps. <kbd>Ctrl</kbd>+<kbd>S</kbd> saves, <kbd>Ctrl</kbd>+<kbd>P</kbd> previews.</p>`],
    ['Numbering', `<p>By default <b>2026/0001</b>, <b>2026/0002</b>… restarting every year. It can be changed under <b>Issuers</b> (e.g. <i>F{any}-{num}</i>), as can the next number. Quotes (P2026/…) and corrective invoices (R2026/…) have their own series.</p>`],
    ['VAT, discounts and IRPF', `<p>Each line has its own VAT rate (21, 10, 4 or 0 %) and an optional discount. The invoice breaks VAT down by rate. Spanish <b>IRPF withholding</b> can be set on the issuer or the customer.</p>`],
    ['Payments', `<p>Issued invoices show as <b>Awaiting payment</b>; after the due date, as <b>Overdue</b>. Each invoice’s ⋮ menu: <b>Mark as paid</b>. Home shows what is still unpaid.</p>`],
    ['Correcting an invoice', `<p>An issued invoice should not be changed: make a <b>corrective invoice</b> (⋮ menu), prepared with the same lines in negative. If nobody has seen the mistake yet, there is also <b>Correct anyway</b>. <b>Cancel</b> keeps it, so numbering has no gaps.</p>`],
    ['Quotes', `<p><b>New quote</b> works the same way. When accepted: ⋮ menu → <b>Convert to invoice</b>.</p>`],
    ['Sending by e-mail', `<p><b>Windows</b>: under <b>Options → E-mail</b> enter your account and invoices are sent directly with the PDF. Gmail needs an <i>app password</i>.<br>
      <b>Android</b>: the share menu opens; pick Gmail, Outlook or WhatsApp, the PDF is already attached.<br>The e-mail text can be changed in Options.</p>`],
    ['For your accountant', `<p><b>Home</b> shows the <b>quarter’s VAT</b> (base and amount per rate). Under <b>Documents</b>, choose the period and make an <b>Excel for the accountant</b> or <b>All PDFs</b>.</p>`],
    ['Backups', `<p>Data lives only on this device. On Windows an automatic copy is made every day you work, in <i>Documents\\Xoriguer Facturació</i>. Even so, now and then use <b>Options → Make a backup</b>.</p>`],
    ['Invoices from the old app', `<p><b>Options → Import from the old app</b> brings customers, products, invoices and the current number. Then choose the old invoices’ <b>PDFs</b>: all their lines are read and the original PDF is kept with each invoice.</p>`],
    ['Recurring invoices and reminders', `<p>An invoice’s ⋮ menu → <b>Repeat it every month, quarter or year</b>: when the day comes, the app prepares a draft. <b>Overdue</b> invoices show on Home with a <b>Remind</b> button.</p>`],
    ['VeriFactu', `<p>When it becomes mandatory: <b>Issuers → VeriFactu → Turn on</b>, then in <b>Options → VeriFactu</b> choose the digital certificate (.p12/.pfx). Every issued invoice will be recorded, carry the “VERI*FACTU” QR code and be sent to the AEAT. Try the <i>Testing</i> environment first.</p>`],
  ],
};
