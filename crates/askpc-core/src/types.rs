use serde::{Deserialize, Serialize};
use std::path::Path;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum FileKind {
    Pdf,
    Doc,
    Image,
    Code,
    Note,
    Sheet,
    Other,
}

impl FileKind {
    pub fn from_path(path: &Path) -> Self {
        let ext = path
            .extension()
            .and_then(|value| value.to_str())
            .unwrap_or_default()
            .to_ascii_lowercase();
        match ext.as_str() {
            "pdf" => Self::Pdf,
            "doc" | "docx" | "odt" | "rtf" => Self::Doc,
            "png" | "jpg" | "jpeg" | "webp" | "gif" | "bmp" => Self::Image,
            "rs" | "js" | "jsx" | "ts" | "tsx" | "py" | "java" | "c" | "cpp" | "h" | "hpp"
            | "go" | "php" | "rb" | "swift" | "kt" | "html" | "css" | "json" | "toml"
            | "yaml" | "yml" => Self::Code,
            "txt" | "md" | "markdown" | "log" => Self::Note,
            "xls" | "xlsx" | "csv" | "ods" => Self::Sheet,
            _ => Self::Other,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Pdf => "pdf",
            Self::Doc => "doc",
            Self::Image => "image",
            Self::Code => "code",
            Self::Note => "note",
            Self::Sheet => "sheet",
            Self::Other => "other",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FolderConfig {
    pub path: String,
    pub enabled: bool,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct ScanStats {
    pub folders: usize,
    pub files_seen: usize,
    pub files_indexed: usize,
    pub files_skipped: usize,
    pub errors: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchHit {
    pub id: String,
    pub title: String,
    pub path: String,
    pub kind: FileKind,
    pub location: String,
    pub snippet: String,
    pub preview: Vec<String>,
    pub match_line: usize,
    pub size: String,
    pub changed: String,
    pub score: f32,
}
