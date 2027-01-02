// Dades d'una app local d'Electron servida a app://<host> (app://local, app://escaner...): localStorage I IndexedDB.
// (Des del 15/12/2026.) L'IndexedDB no es pot llegir de fora (format intern de Chromium) ni copiar a una altra adreça,
// així que el llegeix el mateix WebView2 sota l'adreça d'abans:
//  1. Es copien les carpetes de dades d'Electron (%APPDATA%\<ELECTRON>: IndexedDB, Local Storage, WebStorage) a una
//     carpeta temporal amb forma de perfil del WebView2 (EBWebView\Default). La d'Electron no es toca mai.
//  2. Un WebView2 amagat, amb aquesta carpeta i l'esquema app:// registrat (mateix origen que a Electron), obre una pàgina
//     buida que llegeix tot el localStorage i totes les bases de dades i ho envia al programa (JSON; Blob, Date, ArrayBuffer...
//     amb etiquetes).
//  3. La finestra principal, en la primera càrrega, s'atura (script d'inici), demana aquestes dades (ordre migra_dades),
//     les escriu a https://tauri.localhost (mateixos noms, versions, magatzems i índexs), posa la marca (migra_fet) i torna
//     a carregar la pàgina, ja amb les dades.
// Si alguna cosa falla, la marca diu l'error i el programa s'obre igualment (les dades d'Electron continuen al disc).
use crate::config;
use std::{
    cell::RefCell,
    fs, io,
    path::{Path, PathBuf},
    sync::Mutex,
    time::Duration,
};
use tauri::{AppHandle, Manager};
use webview2_com::{
    take_pwstr, CoreWebView2CustomSchemeRegistration, CoreWebView2EnvironmentOptions, CreateCoreWebView2ControllerCompletedHandler,
    CreateCoreWebView2EnvironmentCompletedHandler, Microsoft::Web::WebView2::Win32::*, WebMessageReceivedEventHandler,
    WebResourceRequestedEventHandler,
};
use windows::Win32::{Foundation::HWND, UI::Shell::SHCreateMemStream};
use windows_core::{HSTRING, PWSTR};

const MARCA: &str = "migrat-electron";
const TEMPORAL: &str = "migra-electron";
const CARPETES: [&str; 3] = ["IndexedDB", "Local Storage", "WebStorage"];
const ESPERA: Duration = Duration::from_secs(90);

static RESULTAT: Mutex<Option<std::sync::mpsc::Sender<Result<String, String>>>> = Mutex::new(None);

thread_local! {
    // el WebView2 amagat ha de viure fins que respon (fil de la interfície)
    static AMAGAT: RefCell<Option<(ICoreWebView2Environment, ICoreWebView2Controller)>> = const { RefCell::new(None) };
}

/// Cal passar les dades? (app local a app://..., sense marca i amb dades d'Electron)
pub fn cal(app: &AppHandle) -> bool {
    if !config::MIGRA_DADES || !config::ORIGEN_ELECTRON.starts_with("app://") {
        return false;
    }
    let (Ok(local), Ok(roaming)) = (app.path().app_local_data_dir(), app.path().data_dir()) else { return false };
    if local.join(MARCA).exists() {
        let _ = fs::remove_dir_all(local.join(TEMPORAL)); // d'un cop anterior
        return false;
    }
    let _ = fs::create_dir_all(&local);
    let vell = roaming.join(config::ELECTRON);
    let _ = fs::copy(vell.join("xoriguer-actualitza.json"), local.join("xoriguer-actualitza.json"));
    if !["IndexedDB", "Local Storage"].iter().any(|c| vell.join(c).is_dir()) {
        let _ = fs::write(local.join(MARCA), "res");
        return false;
    }
    true
}

/// Script d'inici de la finestra principal quan cal passar les dades.
pub fn script() -> String {
    format!(
        r#"(() => {{ if (location.origin !== {origen} || sessionStorage.getItem('xoriguer-migrat')) return;
  const crida = (o, a) => window.__TAURI_INTERNALS__.invoke(o, a);
  try {{ window.stop(); }} catch (e) {{}}
  const posa = () => {{ document.documentElement.innerHTML = '<head><meta charset="utf-8"></head><body style="margin:0;height:100vh;display:grid;place-items:center;background:#1E2A3B;color:#F6EFE2;font:16px system-ui,sans-serif">'
    + {text} + '</body>'; }};
  if (document.documentElement) posa(); else document.addEventListener('readystatechange', posa, {{ once: true }});
  {codi}
  (async () => {{
    let ok = true, error = '';
    try {{ const s = await crida('migra_dades'); if (s) await importa(JSON.parse(s)); }}
    catch (e) {{ ok = false; error = String(e && e.message || e); }}
    try {{ await crida('migra_fet', {{ ok, error }}); }} catch (e) {{}}
    sessionStorage.setItem('xoriguer-migrat', '1');
    location.replace(location.origin + '/index.html');
  }})();
}})();"#,
        origen = serde_json::to_string(crate::LOCAL.trim_end_matches('/')).unwrap(),
        text = serde_json::to_string(&text_espera()).unwrap(),
        codi = CODI_JS
    )
}

fn text_espera() -> String {
    let l = sys_locale::get_locale().unwrap_or_default().to_lowercase();
    let t = if l.starts_with("ca") {
        "Passant les dades de la versió anterior…"
    } else if l.starts_with("es") {
        "Pasando los datos de la versión anterior…"
    } else if l.starts_with("fr") {
        "Transfert des données de la version précédente…"
    } else {
        "Moving the data from the previous version…"
    };
    t.to_string()
}

/// La finestra principal demana les dades d'Electron (JSON) o res si no n'hi ha.
#[tauri::command]
pub async fn migra_dades(app: AppHandle) -> Result<Option<String>, String> {
    if !cal_encara(&app) {
        return Ok(None);
    }
    let (tx, rx) = std::sync::mpsc::channel();
    *RESULTAT.lock().unwrap() = Some(tx);
    let a2 = app.clone();
    app.run_on_main_thread(move || {
        if let Err(e) = comenca(&a2) {
            envia(Err(e));
        }
    })
    .map_err(|e| e.to_string())?;
    let r = tauri::async_runtime::spawn_blocking(move || rx.recv_timeout(ESPERA).unwrap_or_else(|_| Err("temps esgotat".into())))
        .await
        .map_err(|e| e.to_string())?;
    let _ = app.run_on_main_thread(tanca_amagat);
    r.map(Some)
}

/// Les dades ja són a la pàgina nova (o ha fallat): posa la marca i esborra la còpia temporal.
#[tauri::command]
pub fn migra_fet(app: AppHandle, ok: bool, error: String) {
    if let Ok(local) = app.path().app_local_data_dir() {
        let _ = fs::write(local.join(MARCA), if ok { "fet".to_string() } else { format!("error: {error}") });
        let t = local.join(TEMPORAL);
        std::thread::spawn(move || {
            std::thread::sleep(Duration::from_secs(3)); // que el WebView2 amagat hagi alliberat la carpeta
            let _ = fs::remove_dir_all(t);
        });
    }
}

fn cal_encara(app: &AppHandle) -> bool {
    app.path().app_local_data_dir().map(|l| !l.join(MARCA).exists()).unwrap_or(false)
}

fn envia(r: Result<String, String>) {
    if let Some(tx) = RESULTAT.lock().unwrap().take() {
        let _ = tx.send(r);
    }
}

fn tanca_amagat() {
    AMAGAT.with(|a| {
        if let Some((_, c)) = a.borrow_mut().take() {
            unsafe {
                let _ = c.Close();
            }
        }
    });
}

/// (fil de la interfície) copia les dades i obre el WebView2 amagat
fn comenca(app: &AppHandle) -> Result<(), String> {
    let local = app.path().app_local_data_dir().map_err(|e| e.to_string())?;
    let vell = app.path().data_dir().map_err(|e| e.to_string())?.join(config::ELECTRON);
    let carpeta = local.join(TEMPORAL);
    let _ = fs::remove_dir_all(&carpeta);
    let perfil = carpeta.join("EBWebView").join("Default");
    for c in CARPETES {
        if vell.join(c).is_dir() {
            copia(&vell.join(c), &perfil.join(c)).map_err(|e| format!("còpia de {c}: {e}"))?;
        }
    }
    let finestra = app.get_webview_window("main").ok_or("finestra")?;
    let hwnd = finestra.hwnd().map_err(|e| e.to_string())?;
    let hwnd = HWND(hwnd.0);
    let (esquema, host) = esquema_i_host(config::ORIGEN_ELECTRON).ok_or("origen")?;
    unsafe {
        let opcions = CoreWebView2EnvironmentOptions::default();
        let reg = CoreWebView2CustomSchemeRegistration::new(esquema.clone());
        reg.set_treat_as_secure(true);
        reg.set_has_authority_component(true);
        opcions.set_scheme_registrations(vec![Some(reg.into())]);
        let opcions: ICoreWebView2EnvironmentOptions = opcions.into();
        let udf = HSTRING::from(carpeta.as_os_str());
        let filtre = HSTRING::from(format!("{esquema}://{host}/*"));
        let adreca = HSTRING::from(format!("{esquema}://{host}/xoriguer-migra.html"));
        CreateCoreWebView2EnvironmentWithOptions(
            windows_core::PCWSTR::null(),
            &udf,
            &opcions,
            &CreateCoreWebView2EnvironmentCompletedHandler::create(Box::new(move |res, env| {
                let env = match (res, env) {
                    (Ok(()), Some(e)) => e,
                    (r, _) => {
                        envia(Err(format!("entorn: {r:?}")));
                        return Ok(());
                    }
                };
                let env2 = env.clone();
                let (filtre, adreca) = (filtre.clone(), adreca.clone());
                env.CreateCoreWebView2Controller(
                    hwnd,
                    &CreateCoreWebView2ControllerCompletedHandler::create(Box::new(move |res, ctl| {
                        let ctl = match (res, ctl) {
                            (Ok(()), Some(c)) => c,
                            (r, _) => {
                                envia(Err(format!("controlador: {r:?}")));
                                return Ok(());
                            }
                        };
                        let _ = ctl.SetIsVisible(false);
                        let wv = ctl.CoreWebView2()?;
                        let mut tok = 0i64;
                        wv.AddWebResourceRequestedFilter(&filtre, COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL)?;
                        let env3 = env2.clone();
                        wv.add_WebResourceRequested(
                            &WebResourceRequestedEventHandler::create(Box::new(move |_, args| {
                                let Some(args) = args else { return Ok(()) };
                                let cos = PAGINA_EXPORTA.replace("/*CODI*/", CODI_JS);
                                let flux = SHCreateMemStream(Some(cos.as_bytes()));
                                let resp = env3.CreateWebResourceResponse(
                                    flux.as_ref(),
                                    200,
                                    &HSTRING::from("OK"),
                                    &HSTRING::from("Content-Type: text/html; charset=utf-8"),
                                )?;
                                args.SetResponse(&resp)?;
                                Ok(())
                            })),
                            &mut tok,
                        )?;
                        wv.add_WebMessageReceived(
                            &WebMessageReceivedEventHandler::create(Box::new(move |_, args| {
                                let Some(args) = args else { return Ok(()) };
                                let mut m = PWSTR::null();
                                args.TryGetWebMessageAsString(&mut m)?;
                                let m = take_pwstr(m);
                                let v: serde_json::Value = serde_json::from_str(&m).unwrap_or_default();
                                if v["ok"].as_bool() == Some(true) {
                                    envia(Ok(v["dades"].to_string()));
                                } else {
                                    envia(Err(v["error"].as_str().unwrap_or("error").to_string()));
                                }
                                Ok(())
                            })),
                            &mut tok,
                        )?;
                        wv.Navigate(&adreca)?;
                        AMAGAT.with(|a| *a.borrow_mut() = Some((env2.clone(), ctl)));
                        Ok(())
                    })),
                )?;
                Ok(())
            })),
        )
        .map_err(|e| format!("WebView2: {e}"))?;
    }
    Ok(())
}

/// "app://local" -> ("app", "local")
fn esquema_i_host(o: &str) -> Option<(String, String)> {
    let (e, h) = o.split_once("://")?;
    Some((e.to_string(), h.trim_end_matches('/').to_string()))
}

fn copia(de: &Path, a: &Path) -> io::Result<()> {
    fs::create_dir_all(a)?;
    for e in fs::read_dir(de)? {
        let e = e?;
        let nom = e.file_name();
        if nom == "LOCK" {
            continue;
        }
        let (o, d): (PathBuf, PathBuf) = (e.path(), a.join(&nom));
        if e.file_type()?.is_dir() {
            copia(&o, &d)?;
        } else {
            fs::copy(&o, &d)?;
        }
    }
    Ok(())
}

const PAGINA_EXPORTA: &str = r#"<!doctype html><meta charset="utf-8"><script>
/*CODI*/
(async () => {
  try { chrome.webview.postMessage(JSON.stringify({ ok: true, dades: await exporta() })); }
  catch (e) { chrome.webview.postMessage(JSON.stringify({ ok: false, error: String(e && e.message || e) })); }
})();
</script>"#;

/// Codificació de valors (structured clone -> JSON amb etiquetes), exportació i importació.
const CODI_JS: &str = r#"
const B64 = {
  enc(u) { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); },
  dec(b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; },
};
async function enc(v) {
  if (v === null || typeof v === 'boolean' || typeof v === 'string') return v;
  if (v === undefined) return { $: 'u' };
  if (typeof v === 'number') return Number.isFinite(v) ? v : { $: 'n', v: String(v) };
  if (typeof v === 'bigint') return { $: 'bi', v: v.toString() };
  if (Array.isArray(v)) { const o = []; for (const x of v) o.push(await enc(x)); return o; }
  if (v instanceof Date) return { $: 'd', v: v.getTime() };
  if (v instanceof RegExp) return { $: 're', s: v.source, f: v.flags };
  if (typeof Blob !== 'undefined' && v instanceof Blob) {
    const u = new Uint8Array(await v.arrayBuffer());
    return (typeof File !== 'undefined' && v instanceof File) ? { $: 'f', t: v.type, n: v.name, m: v.lastModified, v: B64.enc(u) } : { $: 'b', t: v.type, v: B64.enc(u) };
  }
  if (v instanceof ArrayBuffer) return { $: 'ab', v: B64.enc(new Uint8Array(v)) };
  if (ArrayBuffer.isView(v)) return { $: 'ta', c: v.constructor.name, v: B64.enc(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) };
  if (v instanceof Map) { const o = []; for (const [a, b] of v) o.push([await enc(a), await enc(b)]); return { $: 'm', v: o }; }
  if (v instanceof Set) { const o = []; for (const a of v) o.push(await enc(a)); return { $: 's', v: o }; }
  if (typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = await enc(v[k]); return { $: 'o', v: o }; }
  return null;
}
function dec(x) {
  if (x === null || typeof x !== 'object') return x;
  if (Array.isArray(x)) return x.map(dec);
  switch (x.$) {
    case 'u': return undefined;
    case 'n': return Number(x.v);
    case 'bi': return BigInt(x.v);
    case 'd': return new Date(x.v);
    case 're': return new RegExp(x.s, x.f);
    case 'b': return new Blob([B64.dec(x.v)], { type: x.t });
    case 'f': return new File([B64.dec(x.v)], x.n, { type: x.t, lastModified: x.m });
    case 'ab': return B64.dec(x.v).buffer;
    case 'ta': { const u = B64.dec(x.v); const C = globalThis[x.c];
      if (x.c === 'DataView') return new DataView(u.buffer);
      return C && C.BYTES_PER_ELEMENT ? new C(u.buffer, 0, u.byteLength / C.BYTES_PER_ELEMENT) : u; }
    case 'm': return new Map(x.v.map(([a, b]) => [dec(a), dec(b)]));
    case 's': return new Set(x.v.map(dec));
    case 'o': { const o = {}; for (const k of Object.keys(x.v)) o[k] = dec(x.v[k]); return o; }
  }
  return null;
}
const promesa = (r) => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
async function exporta() {
  const out = { ls: [], db: [] };
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); out.ls.push([k, localStorage.getItem(k)]); }
  const llista = indexedDB.databases ? await indexedDB.databases() : [];
  for (const { name } of llista) {
    const db = await promesa(indexedDB.open(name));
    const d = { name, version: db.version, stores: [] };
    for (const sn of Array.from(db.objectStoreNames)) {
      const cru = await new Promise((ok, ko) => {
        const tx = db.transaction(sn, 'readonly'); const st = tx.objectStore(sn);
        const info = { name: sn, keyPath: st.keyPath, autoIncrement: st.autoIncrement,
          indexes: Array.from(st.indexNames).map((n) => { const ix = st.index(n); return { name: n, keyPath: ix.keyPath, unique: ix.unique, multiEntry: ix.multiEntry }; }) };
        const files = []; const c = st.openCursor();
        c.onsuccess = () => { const k = c.result; if (!k) return; files.push([k.primaryKey, k.value]); k.continue(); };
        tx.oncomplete = () => ok({ info, files }); tx.onerror = () => ko(tx.error); tx.onabort = () => ko(tx.error);
      });
      const files = []; for (const [k, v] of cru.files) files.push([await enc(k), await enc(v)]);
      d.stores.push({ ...cru.info, rows: files });
    }
    db.close(); out.db.push(d);
  }
  return out;
}
async function importa(dades) {
  for (const d of dades.db || []) {
    await promesa(indexedDB.deleteDatabase(d.name)).catch(() => {});
    const r = indexedDB.open(d.name, d.version || 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      for (const s of d.stores) {
        const st = db.createObjectStore(s.name, s.keyPath === null ? { autoIncrement: s.autoIncrement } : { keyPath: s.keyPath, autoIncrement: s.autoIncrement });
        for (const ix of s.indexes || []) st.createIndex(ix.name, ix.keyPath, { unique: ix.unique, multiEntry: ix.multiEntry });
      }
    };
    const db = await promesa(r);
    if (d.stores.length) {
      await new Promise((ok, ko) => {
        const tx = db.transaction(d.stores.map((s) => s.name), 'readwrite');
        for (const s of d.stores) {
          const st = tx.objectStore(s.name);
          for (const [k, v] of s.rows) { if (s.keyPath === null) st.put(dec(v), dec(k)); else st.put(dec(v)); }
        }
        tx.oncomplete = ok; tx.onerror = () => ko(tx.error); tx.onabort = () => ko(tx.error);
      });
    }
    db.close();
  }
  for (const [k, v] of dades.ls || []) { try { localStorage.setItem(k, v); } catch (e) {} }
}
"#;
