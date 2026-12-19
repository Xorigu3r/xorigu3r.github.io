// El pont del club contra els bloquejos de LaLiga (els caps de setmana de partit es bloquegen IP de Cloudflare
// i el servidor del club, …workers.dev, pot deixar de respondre). Cada club el fa amb el SEU compte de Google,
// a Google Apps Script (script.google.com, gratuït, servidors de Google): les dades només passen per comptes del club.
// (Fins a la 2.17.0 era a Deno Deploy, però Deno és de Cloudflare des d'octubre del 2026 i Deploy tanca l'abril del 2027.)
//
// XPont.codi(adreça del servidor) -> el codi per enganxar a Apps Script (Codi.gs) i publicar com a aplicació web.
// - Només reenvia al servidor d'aquest club (l'adreça va dins del codi): no serveix per a res més.
// - Apps Script no deixa llegir capçaleres ni triar l'estat de la resposta, i el navegador no hi pot fer «preflight»:
//   l'app hi envia un POST text/plain amb {v, m, r, h, b} (mètode, ruta, Authorization/X-Inici, cos) i el pont
//   respon sempre 200 amb {pont, host, v, s, b} (estat i cos del servidor del club) o {pont, host, v, error}.
// - GET al pont (doGet): {pont, host, v, ok} per comprovar de quin servidor és.
// - Passa només Authorization i X-Inici; no desa res. Les dades ja hi van xifrades des del mòbil.
(function (arrel) {
'use strict';
const VERSIO = 3;   // 3 (2.18): sense sessió, només les rutes públiques; límit de peticions per minut
const NOM = 'xoriguer-futbol';
function codi(url) {
  const host = new URL(url).host;
  if (!/^[a-z0-9.-]+(:\d+)?$/i.test(host)) throw new Error('adreca');
  return `// Pont de Xoriguer Futbol per al servidor del club ${host} (versió ${VERSIO}).
// Quan el servidor del club no respon (bloquejos de LaLiga a Cloudflare), l'app hi arriba per aquí.
// Només reenvia a aquest servidor; no desa res. Les dades hi passen xifrades.
// Publica'l a «Implementa → Implementació nova → Aplicació web», executat com a tu i amb accés per a «Qualsevol».
var SERVIDOR = 'https://${host}';
var VERSIO = ${VERSIO};
var MAX_COS = 10 * 1024 * 1024;

function doGet(e) {
  return surt({ ok: true });
}

function doPost(e) {
  var q;
  try { q = JSON.parse(e.postData.contents); } catch (x) { return surt({ error: 'peticio' }); }
  if (!q || (q.m !== 'GET' && q.m !== 'POST')) return surt({ error: 'metode' });
  var r = String(q.r || '');
  if (!/^\\/[a-z0-9\\/_-]{0,80}(\\?[^\\s#]{0,600})?$/.test(r) || r.split('?')[0].indexOf('//') >= 0) return surt({ error: 'ruta' });
  var cap = {};
  ['Authorization', 'X-Inici'].forEach(function (k) { if (q.h && typeof q.h[k] === 'string') cap[k] = q.h[k]; });
  // sense una sessió del club, només les rutes públiques (perquè ningú no gasti la quota de Google fent-lo servir de relleu)
  if (!/^(Club|Familia) [a-z0-9]+\\.[A-Za-z0-9_-]{20,}$/.test(cap.Authorization || '') && PUBLIQUES.indexOf(r.split('?')[0]) < 0) return surt({ error: 'sense-sessio' });
  if (!limit()) return surt({ error: 'massa-peticions' });
  var opc = { method: q.m === 'POST' ? 'post' : 'get', headers: cap, muteHttpExceptions: true, followRedirects: false };
  if (q.m === 'POST') {
    var cos = String(q.b || '');
    if (cos.length > MAX_COS) return surt({ error: 'massa-gran' });
    opc.contentType = 'application/json';
    opc.payload = cos;
  }
  try {
    var res = UrlFetchApp.fetch(SERVIDOR + r, opc);
    return surt({ s: res.getResponseCode(), b: res.getContentText() });
  } catch (x) {
    return surt({ error: 'pont-xarxa' });
  }
}

var PUBLIQUES = ['/', '/sal', '/entra', '/inicia', '/inscripcio', '/push/clau', '/push/bustia', '/push/surt'];
// com a molt 600 peticions per minut (un club gran en fa poques desenes)
function limit() {
  var c = CacheService.getScriptCache(), k = 'n' + Math.floor(Date.now() / 60000), n = +(c.get(k) || 0);
  if (n >= 600) return false;
  c.put(k, String(n + 1), 120);
  return true;
}

function surt(o) {
  o.pont = '${NOM}';
  o.host = '${host}';
  o.v = VERSIO;
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
`;
}
// XPont.codiPhp(adreça del servidor) -> pont.php per a un allotjament web del club que NO sigui a Cloudflare
// (PHP 7.0 o més nou, amb curl o allow_url_fopen). Mateix protocol que el d'Apps Script; a més respon CORS i,
// al GET, diu si li arriben capçaleres de Cloudflare (cf: true) -> l'app el rebutja, perquè es bloquejaria igual.
function codiPhp(url) {
  const host = new URL(url).host;
  if (!/^[a-z0-9.-]+(:\d+)?$/i.test(host)) throw new Error('adreca');
  return `<?php
// Pont de Xoriguer Futbol per al servidor del club ${host} (versió ${VERSIO}).
// Quan el servidor del club no respon (bloquejos de LaLiga a Cloudflare), l'app hi arriba per aquí.
// Només reenvia a aquest servidor; no desa res. Les dades hi passen xifrades.
// Puja'l a l'allotjament web del club (no ha de ser a Cloudflare) i enganxa la seva adreça a l'app.
$SERVIDOR = 'https://${host}';
$VERSIO = ${VERSIO};
$MAX_COS = 10 * 1024 * 1024;
// cap avís de PHP a la resposta (podria ensenyar camins de l'allotjament)
@ini_set('display_errors', '0');
error_reporting(0);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Max-Age: 86400');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
$metode = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET';
if ($metode === 'OPTIONS') { http_response_code(204); exit; }

function surt($o) {
  global $VERSIO;
  $o['pont'] = '${NOM}';
  $o['host'] = '${host}';
  $o['v'] = $VERSIO;
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($o);
  exit;
}

if ($metode !== 'POST') {
  $cf = isset($_SERVER['HTTP_CF_RAY']) || isset($_SERVER['HTTP_CF_CONNECTING_IP']);
  surt(array('ok' => true, 'cf' => $cf, 'curl' => function_exists('curl_init')));
}

$entra = file_get_contents('php://input', false, null, 0, $MAX_COS + 4096);
$q = json_decode($entra, true);
if (!is_array($q)) surt(array('error' => 'peticio'));
$m = isset($q['m']) ? $q['m'] : '';
if ($m !== 'GET' && $m !== 'POST') surt(array('error' => 'metode'));
$r = isset($q['r']) && is_string($q['r']) ? $q['r'] : '';
$cami = explode('?', $r, 2);
if (!preg_match('~^/[a-z0-9/_-]{0,80}(\\?[\\x21\\x22\\x24-\\x7e]{0,600})?$~D', $r) || strpos($cami[0], '//') !== false) surt(array('error' => 'ruta'));
$cap = array('Content-Type: application/json');
$aut = '';
foreach (array('Authorization', 'X-Inici') as $k) {
  if (isset($q['h'][$k]) && is_string($q['h'][$k]) && !preg_match('~[\\r\\n]~', $q['h'][$k])) { $cap[] = $k . ': ' . $q['h'][$k]; if ($k === 'Authorization') $aut = $q['h'][$k]; }
}
// sense una sessió del club, només les rutes públiques; i com a molt 600 peticions per minut
$PUBLIQUES = array('/', '/sal', '/entra', '/inicia', '/inscripcio', '/push/clau', '/push/bustia', '/push/surt');
if (!preg_match('~^(Club|Familia) [a-z0-9]+\\.[A-Za-z0-9_-]{20,}$~D', $aut) && !in_array($cami[0], $PUBLIQUES, true)) surt(array('error' => 'sense-sessio'));
$fl = @fopen(sys_get_temp_dir() . '/xoriguer-futbol-pont-' . md5($SERVIDOR), 'c+');
if ($fl && flock($fl, LOCK_EX)) {
  $l = explode(' ', trim((string) stream_get_contents($fl)) . ' 0 0');
  $min = (int) floor(time() / 60);
  $n = ((int) $l[0] === $min) ? (int) $l[1] + 1 : 1;
  ftruncate($fl, 0); rewind($fl); fwrite($fl, $min . ' ' . $n);
  flock($fl, LOCK_UN); fclose($fl);
  if ($n > 600) surt(array('error' => 'massa-peticions'));
}
$cos = null;
if ($m === 'POST') {
  $cos = isset($q['b']) && is_string($q['b']) ? $q['b'] : '';
  if (strlen($cos) > $MAX_COS) surt(array('error' => 'massa-gran'));
}

if (function_exists('curl_init')) {
  $c = curl_init($SERVIDOR . $r);
  curl_setopt($c, CURLOPT_RETURNTRANSFER, true);
  curl_setopt($c, CURLOPT_FOLLOWLOCATION, false);
  curl_setopt($c, CURLOPT_CONNECTTIMEOUT, 10);
  curl_setopt($c, CURLOPT_TIMEOUT, 25);
  curl_setopt($c, CURLOPT_HTTPHEADER, $cap);
  if ($m === 'POST') { curl_setopt($c, CURLOPT_POST, true); curl_setopt($c, CURLOPT_POSTFIELDS, $cos); }
  $b = curl_exec($c);
  $s = curl_getinfo($c, CURLINFO_HTTP_CODE);
  curl_close($c);
  if ($b === false || !$s) surt(array('error' => 'pont-xarxa'));
  surt(array('s' => $s, 'b' => $b));
}
$ctx = stream_context_create(array('http' => array(
  'method' => $m, 'header' => implode("\\r\\n", $cap), 'content' => $m === 'POST' ? $cos : '',
  'ignore_errors' => true, 'follow_location' => 0, 'timeout' => 25)));
$b = @file_get_contents($SERVIDOR . $r, false, $ctx);
$s = 0;
if (isset($http_response_header[0]) && preg_match('~^HTTP/\\S+\\s+(\\d{3})~', $http_response_header[0], $mm)) $s = (int) $mm[1];
if ($b === false || !$s) surt(array('error' => 'pont-xarxa'));
surt(array('s' => $s, 'b' => $b));
`;
}
// l'adreça del pont: https://script.google.com/macros/s/<id>/exec o https://<web del club>/pont.php (sense consulta ni #)
function net(p) {
  try {
    const u = new URL(String(p || '').trim());
    if (u.protocol !== 'https:') return '';
    return u.origin + u.pathname.replace(/\/+$/, '');
  } catch (e) { return ''; }
}
const API = { VERSIO, NOM, codi, codiPhp, net };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
arrel.XPont = API;
})(typeof window !== 'undefined' ? window : globalThis);
