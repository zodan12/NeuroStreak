use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};

use base64::{engine::general_purpose::STANDARD, Engine as _};
use serde_json::Value;

/// App root = folder that contains Lumora.exe (portable / next to installer target).
fn app_root() -> Result<PathBuf, String> {
    let exe = std::env::current_exe().map_err(|e| format!("current_exe: {e}"))?;
    exe.parent()
        .map(|p| p.to_path_buf())
        .ok_or_else(|| "cannot resolve executable directory".to_string())
}

/// All user data lives in `<exe_dir>/data/`.
fn data_dir() -> Result<PathBuf, String> {
    let dir = app_root()?.join("data");
    fs::create_dir_all(&dir).map_err(|e| format!("create data dir: {e}"))?;
    Ok(dir)
}

/// Previous location (`%APPDATA%/Lumora/data`) — used once for migration.
fn legacy_data_dir() -> Option<PathBuf> {
    dirs::data_dir().map(|base| base.join("Lumora").join("data"))
}

fn dir_has_json(dir: &Path) -> bool {
    let Ok(entries) = fs::read_dir(dir) else {
        return false;
    };
    entries.flatten().any(|e| {
        e.path()
            .extension()
            .and_then(|x| x.to_str())
            .is_some_and(|ext| ext.eq_ignore_ascii_case("json"))
    })
}

fn migrate_legacy_data_if_needed(dest: &Path) -> Result<(), String> {
    if dir_has_json(dest) {
        return Ok(());
    }
    let Some(src) = legacy_data_dir() else {
        return Ok(());
    };
    if !src.exists() || src == dest || !dir_has_json(&src) {
        return Ok(());
    }
    for entry in fs::read_dir(&src).map_err(|e| format!("migrate read: {e}"))? {
        let entry = entry.map_err(|e| format!("migrate entry: {e}"))?;
        let path = entry.path();
        if path.extension().and_then(|x| x.to_str()) != Some("json") {
            continue;
        }
        let name = entry.file_name();
        let target = dest.join(&name);
        if !target.exists() {
            fs::copy(&path, &target).map_err(|e| format!("migrate copy {name:?}: {e}"))?;
        }
    }
    Ok(())
}

fn safe_name(name: &str) -> Result<&str, String> {
    if name.is_empty()
        || name.contains("..")
        || name.contains('/')
        || name.contains('\\')
        || !name.ends_with(".json")
    {
        return Err(format!("invalid data file name: {name}"));
    }
    Ok(name)
}

fn file_path(name: &str) -> Result<PathBuf, String> {
    Ok(data_dir()?.join(safe_name(name)?))
}

/// Atomically write JSON text to a data file (temp + rename).
#[tauri::command]
fn write_data_file(name: String, contents: String) -> Result<(), String> {
    let path = file_path(&name)?;
    let tmp = path.with_extension("json.tmp");
    {
        let mut f = fs::File::create(&tmp).map_err(|e| format!("create temp: {e}"))?;
        f.write_all(contents.as_bytes())
            .map_err(|e| format!("write temp: {e}"))?;
        f.sync_all().map_err(|e| format!("sync temp: {e}"))?;
    }
    fs::rename(&tmp, &path).map_err(|e| format!("rename: {e}"))?;
    Ok(())
}

#[tauri::command]
fn read_data_file(name: String) -> Result<Option<String>, String> {
    let path = file_path(&name)?;
    if !path.exists() {
        return Ok(None);
    }
    let s = fs::read_to_string(&path).map_err(|e| format!("read: {e}"))?;
    Ok(Some(s))
}

#[tauri::command]
fn list_data_files() -> Result<Vec<String>, String> {
    let dir = data_dir()?;
    let mut names = Vec::new();
    for entry in fs::read_dir(&dir).map_err(|e| format!("read_dir: {e}"))? {
        let entry = entry.map_err(|e| format!("entry: {e}"))?;
        let name = entry.file_name().to_string_lossy().to_string();
        if name.ends_with(".json") {
            names.push(name);
        }
    }
    names.sort();
    Ok(names)
}

#[tauri::command]
fn data_dir_path() -> Result<String, String> {
    Ok(data_dir()?.to_string_lossy().to_string())
}

#[tauri::command]
fn app_root_path() -> Result<String, String> {
    Ok(app_root()?.to_string_lossy().to_string())
}

#[tauri::command]
fn ensure_data_ready() -> Result<String, String> {
    let root = app_root()?;
    fs::create_dir_all(&root).map_err(|e| format!("create app root: {e}"))?;
    let dir = data_dir()?;
    migrate_legacy_data_if_needed(&dir)?;
    let meta = dir.join("meta.json");
    if !meta.exists() {
        let payload = serde_json::json!({
            "version": 1,
            "created_at": chrono::Utc::now().to_rfc3339(),
            "storage": "exe_sidecar"
        });
        write_json_atomic(&meta, &payload)?;
    }
    Ok(dir.to_string_lossy().to_string())
}

fn hero_dir() -> Result<PathBuf, String> {
    let dir = data_dir()?.join("hero");
    fs::create_dir_all(&dir).map_err(|e| format!("create hero dir: {e}"))?;
    Ok(dir)
}

fn allowed_image_ext(ext: &str) -> Option<&'static str> {
    match ext.to_ascii_lowercase().as_str() {
        "jpg" | "jpeg" => Some("jpg"),
        "png" => Some("png"),
        "webp" => Some("webp"),
        "gif" => Some("gif"),
        "bmp" => Some("bmp"),
        _ => None,
    }
}

fn mime_for_ext(ext: &str) -> &'static str {
    match ext {
        "png" => "image/png",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "bmp" => "image/bmp",
        _ => "image/jpeg",
    }
}

fn clear_hero_files(dir: &Path) -> Result<(), String> {
    if !dir.exists() {
        return Ok(());
    }
    for entry in fs::read_dir(dir).map_err(|e| format!("read hero dir: {e}"))? {
        let entry = entry.map_err(|e| format!("hero entry: {e}"))?;
        let path = entry.path();
        if path.is_file() {
            fs::remove_file(&path).map_err(|e| format!("remove hero file: {e}"))?;
        }
    }
    Ok(())
}

/// Copy a local image into `data/hero/hero.{ext}` and return the stored filename.
#[tauri::command]
fn save_hero_image(source_path: String) -> Result<String, String> {
    let src = PathBuf::from(&source_path);
    if !src.is_file() {
        return Err(format!("file not found: {source_path}"));
    }
    let ext = src
        .extension()
        .and_then(|e| e.to_str())
        .ok_or_else(|| "unsupported image format".to_string())?;
    let normalized = allowed_image_ext(ext).ok_or_else(|| format!("unsupported image format: {ext}"))?;

    let dir = hero_dir()?;
    clear_hero_files(&dir)?;

    let filename = format!("hero.{normalized}");
    let dest = dir.join(&filename);
    fs::copy(&src, &dest).map_err(|e| format!("copy hero image: {e}"))?;
    Ok(filename)
}

/// Return a data URL for the stored hero image, if any.
#[tauri::command]
fn read_hero_image_data_url() -> Result<Option<String>, String> {
    let dir = hero_dir()?;
    if !dir.exists() {
        return Ok(None);
    }
    for entry in fs::read_dir(&dir).map_err(|e| format!("read hero dir: {e}"))? {
        let entry = entry.map_err(|e| format!("hero entry: {e}"))?;
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let ext = path
            .extension()
            .and_then(|e| e.to_str())
            .unwrap_or("");
        if allowed_image_ext(ext).is_none() {
            continue;
        }
        let bytes = fs::read(&path).map_err(|e| format!("read hero image: {e}"))?;
        let encoded = STANDARD.encode(bytes);
        let mime = mime_for_ext(ext);
        return Ok(Some(format!("data:{mime};base64,{encoded}")));
    }
    Ok(None)
}

#[tauri::command]
fn remove_hero_image() -> Result<(), String> {
    clear_hero_files(&hero_dir()?)?;
    Ok(())
}

fn write_json_atomic(path: &Path, value: &Value) -> Result<(), String> {
    let tmp = path.with_extension("json.tmp");
    let text = serde_json::to_string_pretty(value).map_err(|e| e.to_string())?;
    {
        let mut f = fs::File::create(&tmp).map_err(|e| format!("create temp: {e}"))?;
        f.write_all(text.as_bytes())
            .map_err(|e| format!("write temp: {e}"))?;
        f.sync_all().map_err(|e| format!("sync temp: {e}"))?;
    }
    fs::rename(&tmp, path).map_err(|e| format!("rename: {e}"))?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .invoke_handler(tauri::generate_handler![
            write_data_file,
            read_data_file,
            list_data_files,
            data_dir_path,
            app_root_path,
            ensure_data_ready,
            save_hero_image,
            read_hero_image_data_url,
            remove_hero_image
        ])
        .run(tauri::generate_context!())
        .expect("error while running Lumora");
}
