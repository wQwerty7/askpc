use crate::FolderConfig;
use serde::{Deserialize, Serialize};
use std::fs;
use std::io;
use std::path::Path;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Settings {
    pub folders: Vec<FolderConfig>,
    pub hotkey: String,
    pub start_with_windows: bool,
    pub pause_on_battery: bool,
    pub pause_while_gaming: bool,
    pub reduced_motion: bool,
    pub scan_speed: String,
    pub index_limit: String,
    #[serde(default)]
    pub ai_enabled: bool,
    #[serde(default)]
    pub ai_provider: String,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            folders: Vec::new(),
            hotkey: "Ctrl + K".to_string(),
            start_with_windows: true,
            pause_on_battery: true,
            pause_while_gaming: true,
            reduced_motion: false,
            scan_speed: "slow".to_string(),
            index_limit: "2gb".to_string(),
            ai_enabled: false,
            ai_provider: String::new(),
        }
    }
}

impl Settings {
    pub fn load(path: &Path) -> io::Result<Self> {
        if !path.exists() {
            return Ok(Self::default());
        }
        let text = fs::read_to_string(path)?;
        serde_json::from_str(&text).map_err(|error| io::Error::new(io::ErrorKind::InvalidData, error))
    }

    pub fn save(&self, path: &Path) -> io::Result<()> {
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent)?;
        }
        let text = serde_json::to_string_pretty(self)
            .map_err(|error| io::Error::new(io::ErrorKind::InvalidData, error))?;
        fs::write(path, text)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn settings_round_trip() {
        let dir = std::env::temp_dir().join("askpc-core-settings-test");
        let path = dir.join("settings.json");
        let settings = Settings::default();
        settings.save(&path).unwrap();
        let loaded = Settings::load(&path).unwrap();
        assert_eq!(loaded.hotkey, "Ctrl + K");
        let _ = fs::remove_dir_all(dir);
    }
}
