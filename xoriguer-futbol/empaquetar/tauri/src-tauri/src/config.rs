// Generat per Xoriguer-Eines/comu/tauri/genera.py a partir de xoriguer-tauri.json: no l'editis a mà.
#![allow(dead_code)]
/// id de l'app a xoriguer.dev/versions/<APP>/versio.json
pub const APP: &str = "futbol";
pub const NOM: &str = "Xoriguer Futbol";
pub const TITOL: &str = "Xoriguer Futbol";
/// web publicada que carrega el programa (buit: la còpia de dins, https://tauri.localhost/)
pub const WEB: &str = "";
/// carpeta de dades de la versió d'Electron (%APPDATA%\<ELECTRON>)
pub const ELECTRON: &str = "xoriguer-futbol";
/// adreça de la pàgina a Electron (file://, app://<app>); buit si és la mateixa que ara (WEB)
pub const ORIGEN_ELECTRON: &str = "";
pub const MIDA: (f64, f64, f64, f64) = (1e+03, 9e+02, 4e+02, 6e+02);
pub const FONS: (u8, u8, u8) = (30, 42, 59);
/// permisos del navegador que es donen (camera, microfon, ubicacio, notificacions, portapapers)
pub const PERMISOS: &[&str] = &["notificacions", "camera"];
pub const F11: bool = true;
pub const ACTUALITZA: bool = true;
pub const PORTABLE: bool = false;
pub const PONT_ACTUALITZA: bool = false;
pub const PONT_BOTIGUES: bool = false;
pub const BOTIGUES: &[&str] = &[];
pub const PONT_CLOUDFLARE: bool = true;
pub const PONT_FCF: bool = true;
/// false: no es passen les dades d'Electron (Club i Futbol: la clau de xifratge de l'IndexedDB no es pot passar)
pub const MIGRA_DADES: bool = false;
/// fitxers que el programa obre (doble clic, «Obre amb») i funció de la pàgina que els rep: window.<OBRE_FITXER>(nom, bytes)
pub const FITXERS: &[&str] = &[];
pub const OBRE_FITXER: &str = "";
