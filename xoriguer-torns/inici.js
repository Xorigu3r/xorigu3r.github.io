// Idioma del document abans de pintar (era un script en línia; la CSP no els permet).
try { document.documentElement.lang = localStorage.getItem('idioma') || 'ca'; } catch (e) {}
