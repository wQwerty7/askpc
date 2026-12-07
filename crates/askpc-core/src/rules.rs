use std::path::Path;

const SKIP_DIRS: &[&str] = &[
    ".git",
    "node_modules",
    "target",
    "dist",
    "build",
    ".next",
    ".cache",
    "__pycache__",
    ".venv",
    "venv",
    ".idea",
    ".vscode",
];

const SECRET_NAMES: &[&str] = &[
    ".env",
    ".env.local",
    ".env.production",
    "id_rsa",
    "id_ed25519",
    "credentials.json",
    "service-account.json",
];

const SECRET_EXTENSIONS: &[&str] = &["pem", "key", "p12", "pfx", "keystore"];

pub fn should_skip_dir(path: &Path) -> bool {
    let Some(name) = path.file_name().and_then(|value| value.to_str()) else {
        return false;
    };
    SKIP_DIRS.contains(&name)
}

pub fn is_secret_file(path: &Path) -> bool {
    let name = path
        .file_name()
        .and_then(|value| value.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();
    if SECRET_NAMES.contains(&name.as_str()) || name.starts_with(".env.") {
        return true;
    }
    let ext = path
        .extension()
        .and_then(|value| value.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();
    SECRET_EXTENSIONS.contains(&ext.as_str())
}

pub fn should_skip_file(path: &Path, size_bytes: u64) -> bool {
    if is_secret_file(path) {
        return true;
    }
    // Step 3 indexes text-like files up to 8 MB. Large media and archives
    // wait for the dedicated readers in Step 4.
    if size_bytes > 8 * 1024 * 1024 {
        return true;
    }
    let ext = path
        .extension()
        .and_then(|value| value.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();
    matches!(
        ext.as_str(),
        "exe" | "dll" | "zip" | "rar" | "7z" | "mp4" | "mkv" | "mp3" | "wav" | "iso"
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    #[test]
    fn skips_junk_and_secret_files() {
        assert!(should_skip_dir(&PathBuf::from("project/node_modules")));
        assert!(should_skip_dir(&PathBuf::from("project/target")));
        assert!(is_secret_file(&PathBuf::from("project/.env")));
        assert!(is_secret_file(&PathBuf::from("keys/private.pem")));
        assert!(!is_secret_file(&PathBuf::from("notes/invoice.pdf")));
    }
}
