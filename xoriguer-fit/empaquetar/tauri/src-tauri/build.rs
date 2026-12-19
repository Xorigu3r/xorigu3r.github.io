fn main() {
    // les ordres que la pàgina pot cridar (pont.rs); capabilities/default.json diu quines té permeses cada app
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(&["busca", "idioma", "obte", "obre", "cf", "fcf", "llegeix", "desa", "desa_dialeg", "obre_dialeg", "desa_temporal", "buida_temporal", "existeix", "mostra_fitxer", "obre_cami", "carpeta_especial", "obre_extern", "busca_web", "llest", "tanca", "tanca_confirma", "titol", "progres", "versio_app", "migra_dades", "migra_fet", "inicia_sessio", "esborra_sessio", "post_form", "xifra", "desxifra"])),
    )
    .expect("tauri-build");
}
