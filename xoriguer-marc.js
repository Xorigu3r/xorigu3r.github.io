// Xoriguer: cap web de fora no pot mostrar aquesta app dins d'un marc (iframe), contra el «clickjacking».
(function () {
  if (window.top === window.self) return;
  var fora = true;
  try { fora = window.top.location.origin !== window.location.origin; } catch (e) { fora = true; }
  if (fora) document.documentElement.style.display = 'none';
})();
