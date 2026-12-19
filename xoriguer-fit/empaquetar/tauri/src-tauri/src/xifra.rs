// Xifrar petits secrets amb la sessió de Windows (com safeStorage d'Electron; config::PONT_XIFRA, des del 15/12/2026).
// - xifra(text): DPAPI de l'usuari (CryptProtectData) -> base64 de "XD1" + dades.
// - desxifra(b64): "XD1..." amb DPAPI; "v10..." són els que va xifrar la versió d'Electron (safeStorage): AES-256-GCM amb la
//   clau de «Local State» d'Electron (%APPDATA%\<ELECTRON>\Local State, os_crypt.encrypted_key, protegida amb DPAPI).
use crate::config;
use base64::{engine::general_purpose::STANDARD, Engine};
use tauri::{AppHandle, Manager};
use windows::Win32::{
    Foundation::{LocalFree, HLOCAL},
    Security::Cryptography::{CryptProtectData, CryptUnprotectData, CRYPTPROTECT_UI_FORBIDDEN, CRYPT_INTEGER_BLOB},
};

const PREFIX: &[u8] = b"XD1";

fn dpapi(dades: &[u8], protegeix: bool) -> Option<Vec<u8>> {
    unsafe {
        let entra = CRYPT_INTEGER_BLOB { cbData: dades.len() as u32, pbData: dades.as_ptr() as *mut u8 };
        let mut surt = CRYPT_INTEGER_BLOB::default();
        let ok = if protegeix {
            CryptProtectData(&entra, None, None, None, None, CRYPTPROTECT_UI_FORBIDDEN, &mut surt)
        } else {
            CryptUnprotectData(&entra, None, None, None, None, CRYPTPROTECT_UI_FORBIDDEN, &mut surt)
        };
        if ok.is_err() || surt.pbData.is_null() {
            return None;
        }
        let v = std::slice::from_raw_parts(surt.pbData, surt.cbData as usize).to_vec();
        let _ = LocalFree(Some(HLOCAL(surt.pbData as _)));
        Some(v)
    }
}

/// la clau de safeStorage de la versió d'Electron
fn clau_electron(app: &AppHandle) -> Option<Vec<u8>> {
    let f = app.path().data_dir().ok()?.join(config::ELECTRON).join("Local State");
    let v: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(f).ok()?).ok()?;
    let k = STANDARD.decode(v["os_crypt"]["encrypted_key"].as_str()?).ok()?;
    dpapi(k.strip_prefix(b"DPAPI")?, false)
}

#[tauri::command]
pub fn xifra(text: String) -> Option<String> {
    if !config::PONT_XIFRA {
        return None;
    }
    let mut v = PREFIX.to_vec();
    v.extend(dpapi(text.as_bytes(), true)?);
    Some(STANDARD.encode(v))
}

#[tauri::command]
pub fn desxifra(app: AppHandle, b64: String) -> Result<String, String> {
    if !config::PONT_XIFRA {
        return Err("no".into());
    }
    let d = STANDARD.decode(b64.trim()).map_err(|e| e.to_string())?;
    let clar = if let Some(x) = d.strip_prefix(PREFIX) {
        dpapi(x, false).ok_or("No s'ha pogut desxifrar")?
    } else if let Some(x) = d.strip_prefix(b"v10") {
        use aes_gcm::{aead::Aead, Aes256Gcm, KeyInit, Nonce};
        if x.len() < 12 + 16 {
            return Err("dades".into());
        }
        let clau = clau_electron(&app).ok_or("Falta la clau de la versió anterior")?;
        let c = Aes256Gcm::new_from_slice(&clau).map_err(|e| e.to_string())?;
        c.decrypt(Nonce::from_slice(&x[..12]), &x[12..]).map_err(|_| "No s'ha pogut desxifrar".to_string())?
    } else {
        dpapi(&d, false).ok_or("No s'ha pogut desxifrar")?
    };
    String::from_utf8(clar).map_err(|e| e.to_string())
}
