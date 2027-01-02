// Generat per Xoriguer-Eines/comu/tauri/genera.py a partir de xoriguer-tauri.json: no l'editis a mà.
#![allow(dead_code)]
/// id de l'app a xoriguer.dev/versions/<APP>/versio.json
pub const APP: &str = "padel";
pub const NOM: &str = "Xoriguer Pàdel";
pub const TITOL: &str = "Xoriguer Pàdel";
/// web publicada que carrega el programa (buit: la còpia de dins, https://tauri.localhost/)
pub const WEB: &str = "";
/// carpeta de dades de la versió d'Electron (%APPDATA%\<ELECTRON>)
pub const ELECTRON: &str = "xoriguer-padel";
/// adreça de la pàgina a Electron (file://, app://<app>); buit si és la mateixa que ara (WEB)
pub const ORIGEN_ELECTRON: &str = "app://padel";
pub const MIDA: (f64, f64, f64, f64) = (1e+03, 9e+02, 4e+02, 6e+02);
pub const FONS: (u8, u8, u8) = (30, 42, 59);
/// permisos del navegador que es donen (camera, microfon, ubicacio, notificacions, portapapers)
pub const PERMISOS: &[&str] = &[];
pub const F11: bool = true;
pub const ACTUALITZA: bool = true;
pub const PORTABLE: bool = false;
pub const PONT_ACTUALITZA: bool = false;
pub const PONT_BOTIGUES: bool = false;
pub const BOTIGUES: &[&str] = &[];
/// fitxers que el programa obre (doble clic, «Obre amb») i funció de la pàgina que els rep: window.<OBRE_FITXER>(nom, bytes)
pub const FITXERS: &[&str] = &[];
pub const OBRE_FITXER: &str = "";
