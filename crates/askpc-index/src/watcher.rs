use askpc_core::{should_skip_dir, FolderConfig};
use std::collections::HashMap;
use std::path::PathBuf;
use std::time::SystemTime;
use walkdir::WalkDir;

#[derive(Debug, Default, Clone)]
pub struct FolderSnapshot {
    pub files: HashMap<PathBuf, SystemTime>,
}

#[derive(Debug, Default, PartialEq, Eq)]
pub struct SnapshotDiff {
    pub changed: Vec<PathBuf>,
    pub removed: Vec<PathBuf>,
}

impl FolderSnapshot {
    pub fn scan(folders: &[FolderConfig]) -> Self {
        let mut files = HashMap::new();
        for folder in folders.iter().filter(|folder| folder.enabled) {
            for entry in WalkDir::new(&folder.path)
                .follow_links(false)
                .into_iter()
                .filter_entry(|entry| !(entry.file_type().is_dir() && should_skip_dir(entry.path())))
                .flatten()
            {
                if entry.file_type().is_file() {
                    if let Ok(metadata) = entry.metadata() {
                        if let Ok(modified) = metadata.modified() {
                            files.insert(entry.path().to_path_buf(), modified);
                        }
                    }
                }
            }
        }
        Self { files }
    }

    pub fn diff(&self, newer: &Self) -> SnapshotDiff {
        let mut changed = Vec::new();
        let mut removed = Vec::new();
        for (path, modified) in &newer.files {
            if self.files.get(path) != Some(modified) {
                changed.push(path.clone());
            }
        }
        for path in self.files.keys() {
            if !newer.files.contains_key(path) {
                removed.push(path.clone());
            }
        }
        changed.sort();
        removed.sort();
        SnapshotDiff { changed, removed }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn detects_new_and_removed_files() {
        let root = std::env::temp_dir().join("askpc-watcher-test");
        let _ = fs::remove_dir_all(&root);
        fs::create_dir_all(&root).unwrap();
        fs::write(root.join("a.txt"), "hello").unwrap();
        let folders = vec![FolderConfig {
            path: root.to_string_lossy().into_owned(),
            enabled: true,
        }];
        let first = FolderSnapshot::scan(&folders);
        fs::write(root.join("b.txt"), "world").unwrap();
        fs::remove_file(root.join("a.txt")).unwrap();
        let second = FolderSnapshot::scan(&folders);
        let diff = first.diff(&second);
        assert_eq!(diff.changed.len(), 1);
        assert_eq!(diff.removed.len(), 1);
        let _ = fs::remove_dir_all(root);
    }
}
