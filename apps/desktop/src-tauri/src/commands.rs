use askpc_core::{FileKind, FolderConfig, ScanStats, SearchHit, Settings};
use askpc_index::SearchIndex;
use std::path::PathBuf;
use std::process::Command;
use tauri::{AppHandle, Manager};

fn app_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map_err(|error| format!("Could not find the app data folder: {error}"))
}

fn index_dir(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app_dir(app)?.join("index"))
}

fn settings_path(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app_dir(app)?.join("settings.json"))
}

#[tauri::command]
pub fn get_settings(app: AppHandle) -> Result<Settings, String> {
    Settings::load(&settings_path(&app)?).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn save_settings(app: AppHandle, settings: Settings) -> Result<(), String> {
    settings
        .save(&settings_path(&app)?)
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub fn index_folders(app: AppHandle, folders: Vec<FolderConfig>) -> Result<ScanStats, String> {
    let index = SearchIndex::open_or_create(&index_dir(&app)?).map_err(|error| error.to_string())?;
    let settings = Settings::load(&settings_path(&app)?).unwrap_or_default();
    index
        .index_folders_with_speed(&folders, &settings.scan_speed)
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub fn search_files(
    app: AppHandle,
    query: String,
    kind: Option<String>,
    limit: usize,
) -> Result<Vec<SearchHit>, String> {
    let index = SearchIndex::open_or_create(&index_dir(&app)?).map_err(|error| error.to_string())?;
    let kind_filter = kind.as_deref().and_then(|value| match value {
        "pdf" => Some(FileKind::Pdf),
        "doc" => Some(FileKind::Doc),
        "image" => Some(FileKind::Image),
        "code" => Some(FileKind::Code),
        "note" => Some(FileKind::Note),
        "sheet" => Some(FileKind::Sheet),
        _ => None,
    });
    index
        .search(&query, kind_filter, limit)
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub fn delete_index(app: AppHandle) -> Result<(), String> {
    SearchIndex::delete_index(&index_dir(&app)?).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn open_file(path: String) -> Result<(), String> {
    open_path(&path, false)
}

#[tauri::command]
pub fn open_folder(path: String) -> Result<(), String> {
    open_path(&path, true)
}

fn open_path(path: &str, reveal: bool) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        if reveal {
            Command::new("explorer")
                .arg(format!("/select,{path}"))
                .spawn()
                .map_err(|error| error.to_string())?;
        } else {
            Command::new("explorer")
                .arg(path)
                .spawn()
                .map_err(|error| error.to_string())?;
        }
        return Ok(());
    }
    #[cfg(target_os = "macos")]
    {
        let mut command = Command::new("open");
        if reveal {
            command.arg("-R");
        }
        command.arg(path).spawn().map_err(|error| error.to_string())?;
        return Ok(());
    }
    #[cfg(all(not(target_os = "windows"), not(target_os = "macos")))]
    {
        let target = if reveal {
            PathBuf::from(path)
                .parent()
                .map(|parent| parent.to_string_lossy().into_owned())
                .unwrap_or_else(|| path.to_string())
        } else {
            path.to_string()
        };
        Command::new("xdg-open")
            .arg(target)
            .spawn()
            .map_err(|error| error.to_string())?;
        Ok(())
    }
}

#[tauri::command]
pub fn ai_answer(app: AppHandle, question: String) -> Result<String, String> {
    let settings = Settings::load(&settings_path(&app)?).unwrap_or_default();
    if !settings.ai_enabled {
        return Err("AI answers are off. Search works offline without them.".to_string());
    }
    if settings.ai_provider.trim().is_empty() {
        return Err("Choose an AI provider and add your own key first.".to_string());
    }
    let _ = question;
    Err("AI provider connection is not configured in this build.".to_string())
}

#[derive(serde::Serialize)]
pub struct FolderInfo {
    pub name: String,
    pub path: String,
    pub enabled: bool,
}

#[tauri::command]
pub fn default_folders() -> Vec<FolderInfo> {
    let home = std::env::var("USERPROFILE")
        .or_else(|_| std::env::var("HOME"))
        .unwrap_or_default();
    ["Documents", "Downloads", "Desktop", "Pictures"]
        .iter()
        .filter_map(|name| {
            let direct = PathBuf::from(&home).join(name);
            let onedrive = PathBuf::from(&home).join("OneDrive").join(name);
            let path = if direct.exists() { direct } else { onedrive };
            path.exists().then(|| FolderInfo {
                name: name.to_string(),
                path: path.to_string_lossy().into_owned(),
                enabled: *name != "Pictures",
            })
        })
        .collect()
}

#[tauri::command]
pub fn save_ai_key(app: AppHandle, key: String) -> Result<(), String> {
    let dir = app_dir(&app)?;
    std::fs::create_dir_all(&dir).map_err(|error| error.to_string())?;
    std::fs::write(dir.join("ai-key.txt"), key.trim()).map_err(|error| error.to_string())
}

#[tauri::command]
pub fn ai_key_saved(app: AppHandle) -> bool {
    app_dir(&app)
        .map(|dir| dir.join("ai-key.txt").exists())
        .unwrap_or(false)
}
