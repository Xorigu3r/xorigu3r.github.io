// Pont entre la pàgina i el programa (el que a Electron feia el preload):
// - window.xoriguerEscriptori { busca(idioma), idioma(idioma) }: botó «Busca actualitzacions» (config::PONT_ACTUALITZA).
// - window.natiu { obte(url), obre(url), so }: PConfigurador (config::PONT_BOTIGUES); obte només a les botigues permeses.
// - window.XEscriptori { cf(metode, ruta, cos, token), fcf(ruta) }: Club i Futbol (config::PONT_CLOUDFLARE, config::PONT_FCF).
// - Fitxers oberts amb el programa (doble clic, «Obre amb»): window.<config::OBRE_FITXER>(nom, bytes) (Xoriguer FIT) o,
//   amb OBRE_FITXER = "__xo", l'esdeveniment «fitxers» (camins) quan la pàgina diu que és a punt (ordre «llest»).
// - Apps locals amb fitxers (config::PONT_JS, des del 15/12/2026): window.__xo (ordres de fitxers.rs) i el pont.js de
//   l'app, que en fa l'objecte que tenia a Electron (window.xpEscriptori...).
use crate::config;
use std::{path::Path, sync::Mutex};
use tauri::{AppHandle, Manager};

pub fn script() -> String {
    let mut s = String::from(
        "(() => { const crida = (o, a, opc) => window.__TAURI_INTERNALS__.invoke(o, a, opc);\n",
    );
    if !config::PONT_JS.is_empty() {
        s.push_str(XO_JS);
        s.push_str(config::PONT_JS);
        s.push('\n');
    }
    if config::PONT_ACTUALITZA {
        s.push_str(
            "Object.defineProperty(window, 'xoriguerEscriptori', { value: Object.freeze({
  busca: (l) => crida('busca', { idioma: l == null ? null : String(l) }),
  idioma: (l) => { crida('idioma', { idioma: l == null ? null : String(l) }).catch(() => {}); } }) });\n",
        );
    }
    if config::PONT_BOTIGUES {
        s.push_str(
            "const descodifica = (bytes, tipus) => { // com descodifica() de botigues.js: el joc de caràcters de la botiga
  let cs = ((tipus || '').match(/charset=([\\w-]+)/i) || [])[1];
  if (!cs) cs = (new TextDecoder('latin1').decode(bytes.slice(0, 2048)).match(/<meta[^>]+charset=[\"']?([\\w-]+)/i) || [])[1] || 'utf-8';
  try { return new TextDecoder(cs.toLowerCase()).decode(bytes); } catch { return new TextDecoder('utf-8').decode(bytes); } };
Object.defineProperty(window, 'natiu', { value: Object.freeze({
  obte: async (url) => { const r = await crida('obte', { url: String(url) }); return { text: descodifica(new Uint8Array(r.cos), r.tipus), url: r.url }; },
  obre: (url) => crida('obre', { url: String(url) }),
  so: 'win32' }) });\n",
        );
    }
    if config::PONT_CLOUDFLARE || config::PONT_FCF {
        s.push_str("const xe = {};\n");
        if config::PONT_CLOUDFLARE {
            s.push_str(
                "xe.cf = (m, r, c, t) => crida('cf', { metode: String(m), ruta: String(r), cos: c === undefined ? null : c, token: String(t) });\n",
            );
        }
        if config::PONT_FCF {
            // com dadesPaginaEquip() del main.js d'Electron: les dades de l'equip són dins dels trossos de Next.js
            s.push_str(
                r#"const dadesPaginaEquip = (html) => {
  let f = ''; const re = /self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g; let m;
  while ((m = re.exec(String(html || '')))) { try { f += JSON.parse('"' + m[1] + '"'); } catch (e) {} }
  for (let i = f.indexOf('"initialData":{'); i >= 0; i = f.indexOf('"initialData":{', i + 1)) {
    const ini = i + 14; let d = 0, str = false, j = ini;
    for (; j < f.length; j++) { const c = f[j];
      if (str) { if (c === '\\') j++; else if (c === '"') str = false; }
      else if (c === '"') str = true; else if (c === '{') d++; else if (c === '}' && !--d) { j++; break; } }
    try { const o = JSON.parse(f.slice(ini, j));
      if (o && (o.players || o.staff)) return { info: o.info || null, players: o.players || [], staff: o.staff || [], kits: o.kits || [], campos: o.campos || null, matches: o.matches || [] };
    } catch (e) {} }
  return null; };
xe.fcf = async (ruta) => {
  let r; try { r = await crida('fcf', { ruta: String(ruta) }); } catch (e) { throw new Error(String(e)); }
  if (r.estat === 202 || r.estat >= 400) throw new Error(r.estat === 202 ? 'fcf-bloqueig' : 'fcf-' + r.estat);
  if (r.html) { const d = dadesPaginaEquip(r.cos); if (!d) throw new Error('fcf-bloqueig'); return d; }
  try { return JSON.parse(r.cos); } catch (e) { throw new Error('fcf-bloqueig'); } };
"#,
            );
        }
        s.push_str("Object.defineProperty(window, 'XEscriptori', { value: Object.freeze(xe) });\n");
    }
    s.push_str("})();");
    s
}

/// window.__xo: el que fan servir els pont.js de les apps (vegeu fitxers.rs)
const XO_JS: &str = r#"const enc = encodeURIComponent;
const u8 = (d) => d instanceof Uint8Array ? d : typeof d === 'string' ? new TextEncoder().encode(d)
  : d instanceof ArrayBuffer ? new Uint8Array(d) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(d || []);
// la IPC va per postMessage (JSON): base64 és molt més ràpid que una llista de números
const b64 = (d) => { const u = u8(d); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return { b64: btoa(s) }; };
const deB64 = (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
const ev = Object.create(null);
const plataforma = 'windows';
const __xo = Object.freeze({
  crida,
  on: (n, f) => { (ev[n] ||= []).push(f); },
  _emet: (n, d) => { for (const f of ev[n] || []) { try { f(d); } catch (e) { console.error(e); } } },
  _tancar: () => { const e = new Event('beforeunload', { cancelable: true });
    crida(window.dispatchEvent(e) ? 'tanca' : 'tanca_confirma').catch(() => {}); },
  llegeix: async (cami) => deB64(await crida('llegeix', {}, { headers: { 'x-cami': enc(cami) } })),
  desa: (cami, dades) => crida('desa', b64(dades), { headers: { 'x-cami': enc(cami) } }),
  desaDialeg: (nom, dades, filtres, carpeta) => crida('desa_dialeg', b64(dades),
    { headers: { 'x-nom': enc(nom || ''), 'x-filtres': enc(JSON.stringify(filtres || [])), 'x-carpeta': enc(carpeta || '') } }),
  desaTemporal: (nom, dades) => crida('desa_temporal', b64(dades), { headers: { 'x-nom': enc(nom || 'fitxer') } }),
  buidaTemporal: () => crida('buida_temporal'),
  obreDialeg: (o) => crida('obre_dialeg', { multiples: !!(o && o.multiples), filtres: (o && o.filtres) || [], carpetes: !!(o && o.carpetes) }),
  existeix: (cami) => crida('existeix', { cami: String(cami) }),
  mostraFitxer: (cami) => crida('mostra_fitxer', { cami: String(cami) }),
  obreCami: (cami) => crida('obre_cami', { cami: String(cami) }),
  carpeta: (nom) => crida('carpeta_especial', { nom: String(nom) }),
  obreExtern: (url) => crida('obre_extern', { url: String(url) }).catch(() => {}),
  busca: (url) => crida('busca_web', { url: String(url) }),
  llest: () => crida('llest').catch(() => {}),
  tanca: () => crida('tanca').catch(() => {}),
  titol: (t) => crida('titol', { text: String(t || '') }).catch(() => {}),
  progres: (v) => crida('progres', { valor: Number(v) }).catch(() => {}),
  versio: () => crida('versio_app'),
  b64, deB64,
  nom: (cami) => String(cami).split(/[\\/]/).pop(),
});
Object.defineProperty(window, '__xo', { value: __xo });
"#;

// ---- Club i Futbol: crear el servidor del club al compte de Cloudflare (la API no es pot cridar des d'una pàgina) ----
// El token no es guarda enlloc. Només /accounts/... de api.cloudflare.com.
#[tauri::command]
pub async fn cf(metode: String, ruta: String, cos: Option<serde_json::Value>, token: String) -> serde_json::Value {
    let error = |m: &str| serde_json::json!({ "success": false, "errors": [{ "message": m }] });
    let ruta_ok = regex_lite::Regex::new(r"^/accounts(/[A-Za-z0-9_-]+)*(\?[A-Za-z0-9_=&-]*)?$").unwrap();
    if !config::PONT_CLOUDFLARE || !["GET", "POST", "PUT"].contains(&metode.as_str()) || !ruta_ok.is_match(&ruta)
        || token.is_empty() || token.chars().any(|c| c.is_control() || c == ' ')
    {
        return error("ruta");
    }
    tauri::async_runtime::spawn_blocking(move || {
        let url = format!("https://api.cloudflare.com/client/v4{ruta}");
        let r = match (metode.as_str(), cos) {
            ("GET", _) => agent().get(&url).header("Authorization", &format!("Bearer {token}")).call(),
            (m, c) => {
                let cos = serde_json::to_vec(&c.unwrap_or(serde_json::Value::Null)).unwrap_or_default();
                let peticio = if m == "POST" { agent().post(&url) } else { agent().put(&url) };
                peticio
                    .header("Authorization", &format!("Bearer {token}"))
                    .header("Content-Type", "application/json")
                    .send(&cos[..])
            }
        };
        match r {
            Ok(mut r) => r.body_mut().with_config().limit(10 << 20).read_json::<serde_json::Value>().unwrap_or_else(|e| error(&e.to_string())),
            Err(e) => error(&e.to_string()),
        }
    })
    .await
    .unwrap_or_else(|e| error(&e.to_string()))
}

// ---- Futbol: el calendari de la FCF (dades públiques de competició) ----
#[derive(serde::Serialize)]
pub struct Fcf { estat: u16, cos: String, html: bool }

#[tauri::command]
pub async fn fcf(ruta: String) -> Result<Fcf, String> {
    let pagina = regex_lite::Regex::new(r"^/ca/clubs/[a-z0-9-]{1,80}/categories/[a-z0-9-]{1,80}$").unwrap();
    let api = regex_lite::Regex::new(
        r"^/api/competition/(temporadas|disciplines|competicions|grupos|equipos|partidos|classificacio|goleadores)(\?[A-Za-z]+=[0-9]+(&[A-Za-z]+=[0-9]+)*)?$|^/api/clubs/(search\?q=[A-Za-z0-9%._~-]{2,90}|[0-9]{1,8})$",
    )
    .unwrap();
    let html = pagina.is_match(&ruta);
    if !config::PONT_FCF || !(html || api.is_match(&ruta)) {
        return Err("ruta".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let mut r = agent()
            .get(&format!("https://www.fcf.cat{ruta}"))
            .header("Accept", if html { "text/html" } else { "application/json" })
            .header("User-Agent", UA)
            .call()
            .map_err(|e| e.to_string())?;
        let estat = r.status().as_u16();
        let cos = r.body_mut().with_config().limit(20 << 20).read_to_string().map_err(|e| e.to_string())?;
        Ok(Fcf { estat, cos, html })
    })
    .await
    .map_err(|e| e.to_string())?
}

/// sense convertir els 4xx/5xx en error (Cloudflare explica l'error al JSON; la FCF respon 202 quan bloqueja)
fn agent() -> ureq::Agent {
    ureq::Agent::config_builder()
        .timeout_global(Some(std::time::Duration::from_secs(30)))
        .http_status_as_error(false)
        .build()
        .into()
}

// ---- PConfigurador: pàgines de les botigues (sense CORS) ----
const UA: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

#[derive(serde::Serialize)]
pub struct Pagina { cos: Vec<u8>, tipus: String, url: String }

#[tauri::command]
pub async fn obte(url: String) -> Result<Pagina, String> {
    if !config::PONT_BOTIGUES || !config::BOTIGUES.iter().any(|b| url.starts_with(b)) {
        return Err("URL no permesa".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        use ureq::ResponseExt;
        let agent: ureq::Agent = ureq::Agent::config_builder()
            .timeout_global(Some(std::time::Duration::from_secs(25)))
            .build()
            .into();
        let mut r = agent
            .get(&url)
            .header("User-Agent", UA)
            .header("Accept-Language", "es-ES,es;q=0.9")
            .call()
            .map_err(|e| e.to_string())?;
        let tipus = r.headers().get("content-type").and_then(|h| h.to_str().ok()).unwrap_or("").to_string();
        let fi = r.get_uri().to_string();
        let cos = r.body_mut().with_config().limit(20 << 20).read_to_vec().map_err(|e| e.to_string())?;
        Ok(Pagina { cos, tipus, url: fi })
    })
    .await
    .map_err(|e| e.to_string())?
}

#[tauri::command]
pub fn obre(url: String) {
    if config::PONT_BOTIGUES && url.starts_with("https://") {
        crate::obre_fora(&url);
    }
}

// ---- fitxers oberts amb el programa ----
static PENDENTS: Mutex<Vec<String>> = Mutex::new(Vec::new());
static LLEST: Mutex<bool> = Mutex::new(false);
/// la pàgina ha carregat (per demanar-li si es pot tancar)
pub static CARREGADA: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
pub static ESCOLTA: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

const XO: &str = "__xo";

pub fn obre_fitxers(app: &AppHandle, args: &[String]) {
    if config::OBRE_FITXER.is_empty() {
        return;
    }
    let ok: Vec<String> = args
        .iter()
        .filter(|a| {
            let p = Path::new(a.as_str());
            p.is_file()
                && p.extension().and_then(|e| e.to_str()).map(|e| config::FITXERS.iter().any(|x| x.eq_ignore_ascii_case(e))).unwrap_or(false)
        })
        .cloned()
        .collect();
    if ok.is_empty() {
        return;
    }
    if !*LLEST.lock().unwrap() {
        PENDENTS.lock().unwrap().extend(ok);
        return;
    }
    envia(app, ok);
}

pub fn pagina_carregada(app: &AppHandle) {
    CARREGADA.store(true, std::sync::atomic::Ordering::SeqCst);
    if config::OBRE_FITXER == XO {
        return; // s'espera l'ordre «llest»
    }
    *LLEST.lock().unwrap() = true;
    let p = std::mem::take(&mut *PENDENTS.lock().unwrap());
    if !p.is_empty() {
        envia(app, p);
    }
}

/// ordre «llest» (fitxers.rs): la pàgina ja escolta
pub fn llest(app: &AppHandle) {
    ESCOLTA.store(true, std::sync::atomic::Ordering::SeqCst);
    *LLEST.lock().unwrap() = true;
    let p = std::mem::take(&mut *PENDENTS.lock().unwrap());
    if !p.is_empty() {
        envia(app, p);
    }
}

fn envia(app: &AppHandle, fitxers: Vec<String>) {
    let Some(w) = app.get_webview_window("main") else { return };
    if config::OBRE_FITXER == XO {
        let camins: Vec<String> = fitxers
            .iter()
            .filter_map(|f| std::fs::canonicalize(f).ok())
            .map(|p| {
                crate::fitxers::permet(&p);
                p.to_string_lossy().trim_start_matches(r"\\?\").to_string()
            })
            .collect();
        let _ = w.eval(&format!("window.__xo._emet('fitxers', {})", serde_json::to_string(&camins).unwrap()));
        return;
    }
    for f in fitxers {
        let Ok(bytes) = std::fs::read(&f) else { continue };
        let nom = Path::new(&f).file_name().and_then(|n| n.to_str()).unwrap_or("fitxer").to_string();
        let js = format!(
            "window.{}({}, Uint8Array.from(atob({}), c => c.charCodeAt(0)))",
            config::OBRE_FITXER,
            serde_json::to_string(&nom).unwrap(),
            serde_json::to_string(&base64(&bytes)).unwrap()
        );
        let _ = w.eval(&js);
    }
}

fn base64(b: &[u8]) -> String {
    const T: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut s = String::with_capacity(b.len().div_ceil(3) * 4);
    for c in b.chunks(3) {
        let n = (c[0] as u32) << 16 | (*c.get(1).unwrap_or(&0) as u32) << 8 | *c.get(2).unwrap_or(&0) as u32;
        for i in 0..4 {
            if i <= c.len() {
                s.push(T[(n >> (18 - 6 * i) & 63) as usize] as char);
            } else {
                s.push('=');
            }
        }
    }
    s
}
