// Inici de sessió amb un compte de Microsoft (Factures i Facturació, config::PONT_MICROSOFT; des del 15/12/2026),
// com «inicia-sessio», «esborra-sessio» i «post-form» de main.js d'Electron:
// - inicia_sessio(url, redirect): finestra «Microsoft» amb la pàgina de login.microsoftonline.com; quan Microsoft torna a
//   l'adreça «redirect» (amb el codi), es tanca i se'n torna l'adreça. Té una carpeta de dades pròpia (les galetes del
//   compte no es barregen amb les de l'app), que «esborra_sessio» buida.
// - post_form(url, cos): POST application/x-www-form-urlencoded al servidor de testimonis de Microsoft (sense CORS).
use crate::config;
use std::{fs, sync::mpsc, time::Duration};
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

const LOGIN: &str = "https://login.microsoftonline.com/";
const CARPETA: &str = "sessio-microsoft";
const FINESTRA: &str = "microsoft";

fn carpeta(app: &AppHandle) -> Option<std::path::PathBuf> {
    app.path().app_local_data_dir().ok().map(|d| d.join(CARPETA))
}

/// en obrir el programa: si s'havia demanat esborrar la sessió i no s'havia pogut (fitxers en ús), ara
pub fn neteja(app: &AppHandle) {
    if let Some(c) = carpeta(app) {
        if c.join("esborra").exists() {
            let _ = fs::remove_dir_all(&c);
        }
    }
}

#[tauri::command]
pub async fn inicia_sessio(app: AppHandle, url: String, redirect: String) -> Result<Option<String>, String> {
    if !config::PONT_MICROSOFT || !url.starts_with(LOGIN) || !redirect.starts_with("https://") {
        return Ok(None);
    }
    if let Some(w) = app.get_webview_window(FINESTRA) {
        let _ = w.close();
    }
    neteja(&app);
    let (tx, rx) = mpsc::channel::<Option<String>>();
    let a2 = app.clone();
    let (tx1, tx2) = (tx.clone(), tx);
    let dir = carpeta(&app).ok_or("carpeta")?;
    let red = redirect.clone();
    app.run_on_main_thread(move || {
        let principal = a2.get_webview_window("main");
        let mut b = WebviewWindowBuilder::new(&a2, FINESTRA, WebviewUrl::External(url.parse().unwrap()))
            .title("Microsoft")
            .inner_size(520.0, 720.0)
            .data_directory(dir)
            .on_navigation(move |u| {
                let s = u.as_str();
                if s.starts_with(&red) {
                    let _ = tx1.send(Some(s.to_string()));
                    return false;
                }
                if s.starts_with("https://") || s == "about:blank" {
                    true
                } else {
                    false
                }
            });
        if let Some(p) = &principal {
            b = b.parent(p).unwrap_or_else(|e| panic!("{e}"));
        }
        match b.build() {
            Ok(w) => {
                w.on_window_event(move |e| {
                    if let tauri::WindowEvent::Destroyed = e {
                        let _ = tx2.send(None);
                    }
                });
            }
            Err(_) => {
                let _ = tx2.send(None);
            }
        }
    })
    .map_err(|e| e.to_string())?;
    let r = tauri::async_runtime::spawn_blocking(move || rx.recv_timeout(Duration::from_secs(900)).unwrap_or(None))
        .await
        .map_err(|e| e.to_string())?;
    if let Some(w) = app.get_webview_window(FINESTRA) {
        let _ = w.close();
    }
    Ok(r)
}

#[tauri::command]
pub async fn esborra_sessio(app: AppHandle) -> bool {
    if let Some(w) = app.get_webview_window(FINESTRA) {
        let _ = w.close();
    }
    let Some(c) = carpeta(&app) else { return false };
    if !c.exists() {
        return true;
    }
    for _ in 0..10 {
        if fs::remove_dir_all(&c).is_ok() || !c.exists() {
            return true;
        }
        let _ = tauri::async_runtime::spawn_blocking(|| std::thread::sleep(Duration::from_millis(300))).await;
    }
    // encara en ús: s'esborrarà en tornar-la a obrir o en obrir el programa
    let _ = fs::write(c.join("esborra"), "");
    true
}

#[derive(serde::Serialize)]
pub struct Resposta {
    status: u16,
    text: String,
}

#[tauri::command]
pub async fn post_form(url: String, cos: String) -> Result<Resposta, String> {
    if !config::PONT_MICROSOFT || !url.starts_with(LOGIN) || std::env::var_os("XORIGUER_PROVA").is_some() {
        return Err("url".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let agent: ureq::Agent = ureq::Agent::config_builder()
            .timeout_global(Some(Duration::from_secs(30)))
            .http_status_as_error(false)
            .build()
            .into();
        let mut r = agent
            .post(&url)
            .header("Content-Type", "application/x-www-form-urlencoded")
            .send(cos.as_bytes())
            .map_err(|e| e.to_string())?;
        let status = r.status().as_u16();
        let text = r.body_mut().read_to_string().map_err(|e| e.to_string())?;
        Ok(Resposta { status, text })
    })
    .await
    .map_err(|e| e.to_string())?
}
