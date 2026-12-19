// Ordres comunes per a les apps locals que a Electron tenien un preload amb fitxers (des del 15/12/2026):
// diàlegs d'obrir i desar, llegir i desar al mateix camí, carpetes de Windows, enllaços i tancar. Cada app té el seu
// pont.js (camp «pont_js» de xoriguer-tauri.json) que fa amb aquestes ordres el mateix objecte que tenia a Electron
// (window.xpEscriptori, window.xsEscriptori...).
// Les dades binàries van sense JSON (cos de la petició i tauri::ipc::Response); el nom i el camí, en capçaleres
// (codificats amb encodeURIComponent).
// Seguretat: només es llegeixen o s'escriuen camins que l'usuari ha triat (diàlegs, fitxers oberts amb el programa) o
// amb una extensió de config::FITXERS (fitxers recents); les còpies temporals van a %TEMP%\<NOM>.
use crate::config;
use std::{
    collections::HashSet,
    fs,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{ipc::{InvokeBody, Request}, AppHandle, Manager, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

static PERMESOS: Mutex<Option<HashSet<PathBuf>>> = Mutex::new(None);

pub fn permet(p: &Path) {
    if let Ok(c) = fs::canonicalize(p).or_else(|_| Ok::<_, ()>(p.to_path_buf())) {
        PERMESOS.lock().unwrap().get_or_insert_with(HashSet::new).insert(c);
    }
}

fn es_permes(p: &Path) -> bool {
    let c = fs::canonicalize(p).unwrap_or_else(|_| p.to_path_buf());
    if PERMESOS.lock().unwrap().as_ref().is_some_and(|s| s.contains(&c)) {
        return true;
    }
    let ext = p.extension().and_then(|e| e.to_str()).unwrap_or("");
    !ext.is_empty() && config::FITXERS.iter().any(|x| x.eq_ignore_ascii_case(ext))
}

fn capcalera(r: &Request<'_>, nom: &str) -> String {
    r.headers().get(nom).and_then(|v| v.to_str().ok()).map(desescapa).unwrap_or_default()
}

fn cos(r: &Request<'_>) -> Vec<u8> {
    // la IPC per protocol propi no funciona amb aquest WebView2 (va per postMessage, en JSON): el pont.js envia base64
    if let InvokeBody::Json(v) = r.body() {
        if let Some(b) = v.get("b64").and_then(|x| x.as_str()) {
            use base64::Engine;
            return base64::engine::general_purpose::STANDARD.decode(b).unwrap_or_default();
        }
    }
    match r.body() {
        InvokeBody::Raw(b) => b.clone(),
        // si la IPC va per postMessage, el Uint8Array arriba com una llista de números
        InvokeBody::Json(serde_json::Value::Array(a)) => a.iter().map(|x| x.as_u64().unwrap_or(0) as u8).collect(),
        InvokeBody::Json(serde_json::Value::Object(o)) => {
            // {"0": 37, "1": 80...}
            let mut v: Vec<(usize, u8)> = o.iter().filter_map(|(k, x)| Some((k.parse().ok()?, x.as_u64()? as u8))).collect();
            v.sort_by_key(|x| x.0);
            v.into_iter().map(|x| x.1).collect()
        }
        InvokeBody::Json(v) => v.as_str().map(|s| s.as_bytes().to_vec()).unwrap_or_default(),
    }
}

fn desescapa(s: &str) -> String {
    let b = s.as_bytes();
    let mut v = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(x) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                v.push(x);
                i += 3;
                continue;
            }
        }
        v.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&v).into_owned()
}

/// nom de fitxer sense camí ni caràcters prohibits
pub fn net_nom(s: &str) -> String {
    let n = Path::new(s).file_name().and_then(|n| n.to_str()).unwrap_or("");
    let n: String = n.chars().map(|c| if c.is_control() || r#"\/:*?"<>|"#.contains(c) { '-' } else { c }).collect();
    let n = n.trim().to_string();
    if n.is_empty() || n.chars().all(|c| c == '.') { "fitxer".into() } else { n }
}

/// escriu amb un fitxer temporal i el canvia de nom (no es queda mai a mitges)
pub fn escriu(cami: &Path, dades: &[u8]) -> std::io::Result<()> {
    let tmp = cami.with_file_name(format!("{}.xo-tmp", cami.file_name().and_then(|n| n.to_str()).unwrap_or("fitxer")));
    fs::write(&tmp, dades)?;
    fs::rename(&tmp, cami).or_else(|_| {
        let r = fs::copy(&tmp, cami).map(|_| ());
        let _ = fs::remove_file(&tmp);
        r
    })
}

#[derive(serde::Deserialize)]
pub struct Filtre {
    name: String,
    extensions: Vec<String>,
}

pub fn carpeta(app: &AppHandle, nom: &str) -> Option<PathBuf> {
    let p = app.path();
    match nom {
        "documents" => p.document_dir().ok(),
        "music" | "musica" => p.audio_dir().ok(),
        "imatges" | "pictures" => p.picture_dir().ok(),
        "baixades" | "downloads" => p.download_dir().ok(),
        "temp" => Some(std::env::temp_dir().join(config::NOM)),
        _ => None,
    }
}

/// Diàleg «Desa com a»: cos = dades; capçaleres x-nom, x-filtres (JSON), x-carpeta (documents, una carpeta permesa...).
/// Torna el camí o null si es cancel·la.
#[tauri::command]
pub async fn desa_dialeg(app: AppHandle, window: WebviewWindow, request: Request<'_>) -> Result<Option<String>, String> {
    let nom = net_nom(&capcalera(&request, "x-nom"));
    let filtres: Vec<Filtre> = serde_json::from_str(&capcalera(&request, "x-filtres")).unwrap_or_default();
    let dir = capcalera(&request, "x-carpeta");
    let dades = cos(&request);
    let inici = if dir.is_empty() {
        carpeta(&app, "documents")
    } else {
        carpeta(&app, &dir).or_else(|| Some(PathBuf::from(&dir)).filter(|d| d.is_absolute()))
    };
    tauri::async_runtime::spawn_blocking(move || {
        let mut d = app.dialog().file().set_parent(&window).set_file_name(&nom);
        if let Some(i) = inici {
            let _ = fs::create_dir_all(&i);
            d = d.set_directory(i);
        }
        for f in &filtres {
            let e: Vec<&str> = f.extensions.iter().map(|s| s.as_str()).collect();
            d = d.add_filter(&f.name, &e);
        }
        let Some(c) = d.blocking_save_file().and_then(|f| f.into_path().ok()) else { return Ok(None) };
        escriu(&c, &dades).map_err(|e| e.to_string())?;
        permet(&c);
        Ok(Some(c.to_string_lossy().into_owned()))
    })
    .await
    .map_err(|e| e.to_string())?
}

/// Diàleg «Obre»: torna els camins triats (fitxers o carpetes).
#[tauri::command]
pub async fn obre_dialeg(app: AppHandle, window: WebviewWindow, multiples: bool, filtres: Vec<Filtre>, carpetes: Option<bool>) -> Result<Vec<String>, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let mut d = app.dialog().file().set_parent(&window);
        for f in &filtres {
            let e: Vec<&str> = f.extensions.iter().map(|s| s.as_str()).collect();
            d = d.add_filter(&f.name, &e);
        }
        let triats: Vec<PathBuf> = match (carpetes.unwrap_or(false), multiples) {
            (true, true) => d.blocking_pick_folders().unwrap_or_default().into_iter().filter_map(|f| f.into_path().ok()).collect(),
            (true, false) => d.blocking_pick_folder().and_then(|f| f.into_path().ok()).into_iter().collect(),
            (false, true) => d.blocking_pick_files().unwrap_or_default().into_iter().filter_map(|f| f.into_path().ok()).collect(),
            (false, false) => d.blocking_pick_file().and_then(|f| f.into_path().ok()).into_iter().collect(),
        };
        triats
            .into_iter()
            .map(|p| {
                permet(&p);
                p.to_string_lossy().into_owned()
            })
            .collect::<Vec<String>>()
    })
    .await
    .map_err(|e| e.to_string())
}

/// Bytes d'un fitxer permès (camí a x-cami).
#[tauri::command]
pub fn llegeix(request: Request<'_>) -> Result<String, String> {
    let c = PathBuf::from(capcalera(&request, "x-cami"));
    if !es_permes(&c) {
        return Err("camí no permès".into());
    }
    use base64::Engine;
    fs::read(&c).map(|b| base64::engine::general_purpose::STANDARD.encode(b)).map_err(|e| e.to_string())
}

/// Desa al mateix camí (x-cami) un fitxer permès.
#[tauri::command]
pub fn desa(request: Request<'_>) -> Result<bool, String> {
    let c = PathBuf::from(capcalera(&request, "x-cami"));
    if !c.is_absolute() || !es_permes(&c) {
        return Err("camí no permès".into());
    }
    escriu(&c, &cos(&request)).map_err(|e| e.to_string())?;
    Ok(true)
}

/// Desa a %TEMP%\<NOM>\<x-nom> (per obrir-lo amb un altre programa) i en torna el camí.
#[tauri::command]
pub fn desa_temporal(request: Request<'_>) -> Result<String, String> {
    let dir = std::env::temp_dir().join(config::NOM);
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let c = dir.join(net_nom(&capcalera(&request, "x-nom")));
    fs::write(&c, cos(&request)).map_err(|e| e.to_string())?;
    permet(&c);
    Ok(c.to_string_lossy().into_owned())
}

/// Buida la carpeta temporal del programa (els fitxers en ús es queden).
#[tauri::command]
pub fn buida_temporal() {
    let dir = std::env::temp_dir().join(config::NOM);
    if let Ok(r) = fs::read_dir(&dir) {
        for e in r.flatten() {
            let _ = fs::remove_file(e.path());
        }
    }
}

#[tauri::command]
pub fn existeix(cami: String) -> bool {
    Path::new(&cami).exists()
}

/// Mostra el fitxer a l'Explorador (seleccionat).
#[tauri::command]
pub fn mostra_fitxer(cami: String) {
    let p = PathBuf::from(&cami);
    if p.exists() {
        let _ = tauri_plugin_opener::reveal_item_in_dir(p);
    }
}

/// Obre amb el programa de Windows un fitxer permès o una carpeta (p. ex. «Xoriguer Factures» a Documents).
#[tauri::command]
pub fn obre_cami(app: AppHandle, cami: String) -> bool {
    let p = PathBuf::from(&cami);
    let carpeta_ok = p.is_dir() && carpeta(&app, "documents").is_some_and(|d| p.starts_with(d));
    if !(carpeta_ok || (p.is_file() && es_permes(&p))) {
        return false;
    }
    tauri_plugin_opener::open_path(p, None::<&str>).is_ok()
}

#[tauri::command]
pub fn carpeta_especial(app: AppHandle, nom: String) -> Option<String> {
    carpeta(&app, &nom).map(|p| p.to_string_lossy().into_owned())
}

#[tauri::command]
pub fn obre_extern(url: String) {
    crate::obre_fora(&url);
}

/// Text d'una adreça de xoriguer.dev (o del mirall de GitHub), sense memòria cau.
#[tauri::command]
pub async fn busca_web(url: String) -> Result<String, String> {
    if !(url.starts_with("https://xoriguer.dev/") || url.starts_with("https://xorigu3r.github.io/")) {
        return Err("url".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let agent: ureq::Agent = ureq::Agent::config_builder().timeout_global(Some(std::time::Duration::from_secs(20))).build().into();
        let mut r = agent.get(&url).header("Cache-Control", "no-cache").call().map_err(|e| e.to_string())?;
        r.body_mut().with_config().limit(20 << 20).read_to_string().map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}

/// La pàgina ja escolta els fitxers oberts amb el programa: els que esperaven s'envien.
#[tauri::command]
pub fn llest(app: AppHandle) {
    crate::pont::llest(&app);
}

/// Tanca el programa (després que la pàgina hagi dit que es pot).
#[tauri::command]
pub fn tanca(app: AppHandle) {
    crate::TANCANT.store(true, std::sync::atomic::Ordering::SeqCst);
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.close();
    }
}

#[tauri::command]
pub fn titol(window: WebviewWindow, text: String) {
    let _ = window.set_title(if text.trim().is_empty() { config::TITOL } else { &text });
}

/// Barra de progrés a la icona de la barra de tasques (-1: cap).
#[tauri::command]
pub fn progres(window: WebviewWindow, valor: f64) {
    use tauri::window::{ProgressBarState, ProgressBarStatus};
    let s = if valor < 0.0 {
        ProgressBarState { status: Some(ProgressBarStatus::None), progress: None }
    } else {
        ProgressBarState { status: Some(ProgressBarStatus::Normal), progress: Some((valor.clamp(0.0, 1.0) * 100.0) as u64) }
    };
    let _ = window.set_progress_bar(s);
}

/// La pàgina té canvis sense desar (beforeunload): es pregunta abans de tancar.
#[tauri::command]
pub async fn tanca_confirma(app: AppHandle, window: WebviewWindow) {
    use tauri_plugin_dialog::{MessageDialogButtons, MessageDialogKind};
    let l = sys_locale::get_locale().unwrap_or_default().to_lowercase();
    let (titol, text, surt, queda) = if l.starts_with("ca") {
        ("Hi ha canvis sense desar", "Si surts ara, es perdran els canvis que no has desat.", "Surt sense desar", "Cancel·la")
    } else if l.starts_with("es") {
        ("Hay cambios sin guardar", "Si sales ahora, se perderán los cambios que no has guardado.", "Salir sin guardar", "Cancelar")
    } else if l.starts_with("fr") {
        ("Modifications non enregistrées", "Si vous quittez maintenant, les modifications non enregistrées seront perdues.", "Quitter sans enregistrer", "Annuler")
    } else {
        ("Unsaved changes", "If you quit now, the changes you haven't saved will be lost.", "Quit without saving", "Cancel")
    };
    let a2 = app.clone();
    let surt_ = tauri::async_runtime::spawn_blocking(move || {
        a2.dialog()
            .message(text)
            .title(titol)
            .kind(MessageDialogKind::Warning)
            .parent(&window)
            .buttons(MessageDialogButtons::OkCancelCustom(surt.into(), queda.into()))
            .blocking_show()
    })
    .await
    .unwrap_or(false);
    if surt_ {
        tanca(app);
    }
}

/// Versió del programa (la de l'instal·lador).
#[tauri::command]
pub fn versio_app(app: AppHandle) -> String {
    std::env::var("XORIGUER_VERSIO_PROVA").unwrap_or_else(|_| app.package_info().version.to_string())
}
