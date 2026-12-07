pub mod watcher;

use askpc_core::{should_skip_dir, should_skip_file, FileKind, FolderConfig, ScanStats, SearchHit};
use askpc_parsers::{extract_text, preview_around};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use tantivy::collector::TopDocs;
use tantivy::query::{BooleanQuery, Occur, QueryParser, TermQuery};
use tantivy::schema::{Field, IndexRecordOption, Schema, Value, STORED, STRING, TEXT};
use tantivy::{doc, Index, IndexWriter, ReloadPolicy, Term};
use walkdir::WalkDir;

pub struct SearchIndex {
    index: Index,
    fields: Fields,
}

#[derive(Clone)]
struct Fields {
    path: Field,
    title: Field,
    body: Field,
    kind: Field,
    snippet: Field,
    preview: Field,
    location: Field,
    locations: Field,
    size: Field,
    changed: Field,
}

pub type IndexResult<T> = Result<T, Box<dyn std::error::Error + Send + Sync>>;

impl SearchIndex {
    pub fn open_or_create(dir: &Path) -> IndexResult<Self> {
        fs::create_dir_all(dir)?;
        let (schema, fields) = build_schema();
        let index = match Index::open_or_create(tantivy::directory::MmapDirectory::open(dir)?, schema.clone()) {
            Ok(index) => index,
            Err(_) => {
                // Older index schema. Rebuild cleanly instead of failing search.
                fs::remove_dir_all(dir)?;
                fs::create_dir_all(dir)?;
                Index::open_or_create(tantivy::directory::MmapDirectory::open(dir)?, schema)?
            }
        };
        Ok(Self { index, fields })
    }

    pub fn index_folders(&self, folders: &[FolderConfig]) -> IndexResult<ScanStats> {
        self.index_folders_with_speed(folders, "slow")
    }

    pub fn index_folders_with_speed(
        &self,
        folders: &[FolderConfig],
        scan_speed: &str,
    ) -> IndexResult<ScanStats> {
        let mut writer: IndexWriter = self.index.writer(50_000_000)?;
        let mut stats = ScanStats::default();

        for folder in folders.iter().filter(|folder| folder.enabled) {
            stats.folders += 1;
            let root = PathBuf::from(&folder.path);
            for entry in WalkDir::new(&root).follow_links(false).into_iter().filter_entry(|entry| {
                !(entry.file_type().is_dir() && should_skip_dir(entry.path()))
            }) {
                let entry = match entry {
                    Ok(entry) => entry,
                    Err(_) => {
                        stats.errors += 1;
                        continue;
                    }
                };
                if !entry.file_type().is_file() {
                    continue;
                }
                stats.files_seen += 1;
                let path = entry.path();
                let metadata = match entry.metadata() {
                    Ok(metadata) => metadata,
                    Err(_) => {
                        stats.errors += 1;
                        continue;
                    }
                };
                if should_skip_file(path, metadata.len()) {
                    stats.files_skipped += 1;
                    continue;
                }
                let extracted = match extract_text(path) {
                    Ok(extracted) => extracted,
                    Err(_) => {
                        stats.files_skipped += 1;
                        continue;
                    }
                };

                let path_text = path.to_string_lossy().into_owned();
                writer.delete_term(Term::from_field_text(self.fields.path, &path_text));
                let title = path
                    .file_name()
                    .and_then(|value| value.to_str())
                    .unwrap_or("Untitled")
                    .to_string();
                let first_line = extracted
                    .lines
                    .iter()
                    .find(|line| !line.trim().is_empty())
                    .cloned()
                    .unwrap_or_default();
                let preview_json = serde_json::to_string(&extracted.lines)?;
                let locations_json = serde_json::to_string(&extracted.locations)?;
                writer.add_document(doc!(
                    self.fields.path => path_text,
                    self.fields.title => title,
                    self.fields.body => extracted.text,
                    self.fields.kind => extracted.kind.as_str(),
                    self.fields.snippet => first_line,
                    self.fields.preview => preview_json,
                    self.fields.location => extracted.locations.first().cloned().unwrap_or_else(|| "Line 1".to_string()),
                    self.fields.locations => locations_json,
                    self.fields.size => format_size(metadata.len()),
                    self.fields.changed => format_changed(metadata.modified().ok()),
                ))?;
                stats.files_indexed += 1;
                // Low-end mode: tiny pauses keep old CPUs responsive.
                if scan_speed == "slow" && stats.files_indexed % 20 == 0 {
                    std::thread::sleep(std::time::Duration::from_millis(8));
                } else if scan_speed == "balanced" && stats.files_indexed % 100 == 0 {
                    std::thread::sleep(std::time::Duration::from_millis(3));
                }
            }
        }

        writer.commit()?;
        Ok(stats)
    }

    pub fn search(&self, query: &str, kind_filter: Option<FileKind>, limit: usize) -> IndexResult<Vec<SearchHit>> {
        let reader = self
            .index
            .reader_builder()
            .reload_policy(ReloadPolicy::OnCommitWithDelay)
            .try_into()?;
        reader.reload()?;
        let searcher = reader.searcher();
        let mut parser = QueryParser::for_index(&self.index, vec![self.fields.title, self.fields.body]);
        parser.set_field_boost(self.fields.title, 2.0);
        let clean_query = query.trim();
        let escaped = escape_query(clean_query);
        let text_query = if escaped.is_empty() {
            parser.parse_query("*")?
        } else {
            parser.parse_query(&escaped)?
        };

        let final_query: Box<dyn tantivy::query::Query> = if let Some(kind) = kind_filter {
            let kind_query = TermQuery::new(
                Term::from_field_text(self.fields.kind, kind.as_str()),
                IndexRecordOption::Basic,
            );
            Box::new(BooleanQuery::new(vec![
                (Occur::Must, text_query),
                (Occur::Must, Box::new(kind_query)),
            ]))
        } else {
            text_query
        };

        let top_docs = searcher.search(&final_query, &TopDocs::with_limit(limit.max(1)))?;
        let mut hits = Vec::new();
        for (score, address) in top_docs {
            let document: tantivy::TantivyDocument = searcher.doc(address)?;
            let get_text = |field: Field| {
                document
                    .get_first(field)
                    .and_then(|value| value.as_str())
                    .unwrap_or_default()
                    .to_string()
            };
            let path = get_text(self.fields.path);
            if !Path::new(&path).exists() {
                continue;
            }
            let kind = kind_from_str(&get_text(self.fields.kind));
            let all_lines: Vec<String> =
                serde_json::from_str(&get_text(self.fields.preview)).unwrap_or_default();
            let locations: Vec<String> =
                serde_json::from_str(&get_text(self.fields.locations)).unwrap_or_default();
            let match_index = find_match_line(&all_lines, clean_query);
            let (preview, match_line) = preview_around(&all_lines, match_index, 3);
            let snippet = all_lines.get(match_index).cloned().unwrap_or_else(|| get_text(self.fields.snippet));
            hits.push(SearchHit {
                id: path.clone(),
                title: get_text(self.fields.title),
                path,
                kind,
                location: locations.get(match_index).cloned().unwrap_or_else(|| format!("Line {}", match_index + 1)),
                snippet,
                preview,
                match_line,
                size: get_text(self.fields.size),
                changed: get_text(self.fields.changed),
                score,
            });
        }
        Ok(hits)
    }

    pub fn delete_index(dir: &Path) -> std::io::Result<()> {
        if dir.exists() {
            fs::remove_dir_all(dir)?;
        }
        Ok(())
    }
}

fn build_schema() -> (Schema, Fields) {
    let mut builder = Schema::builder();
    let fields = Fields {
        path: builder.add_text_field("path", STRING | STORED),
        title: builder.add_text_field("title", TEXT | STORED),
        body: builder.add_text_field("body", TEXT),
        kind: builder.add_text_field("kind", STRING | STORED),
        snippet: builder.add_text_field("snippet", STORED),
        preview: builder.add_text_field("preview", STORED),
        location: builder.add_text_field("location", STORED),
        locations: builder.add_text_field("locations", STORED),
        size: builder.add_text_field("size", STORED),
        changed: builder.add_text_field("changed", STORED),
    };
    (builder.build(), fields)
}

fn escape_query(query: &str) -> String {
    query
        .split_whitespace()
        .map(|word| {
            word.chars()
                .filter(|ch| ch.is_alphanumeric() || *ch == '_' || *ch == '-')
                .collect::<String>()
        })
        .filter(|word| !word.is_empty() && !matches!(word.as_str(), "AND" | "OR" | "NOT"))
        .collect::<Vec<_>>()
        .join(" ")
}

fn find_match_line(lines: &[String], query: &str) -> usize {
    let words: Vec<String> = query
        .to_lowercase()
        .split_whitespace()
        .filter(|word| word.len() > 2)
        .map(|word| word.to_string())
        .collect();
    lines
        .iter()
        .enumerate()
        .map(|(index, line)| {
            let lower = line.to_lowercase();
            let score = words.iter().filter(|word| lower.contains(*word)).count();
            (index, score)
        })
        .max_by_key(|(_, score)| *score)
        .filter(|(_, score)| *score > 0)
        .map(|(index, _)| index)
        .unwrap_or(0)
}

fn kind_from_str(value: &str) -> FileKind {
    match value {
        "pdf" => FileKind::Pdf,
        "doc" => FileKind::Doc,
        "image" => FileKind::Image,
        "code" => FileKind::Code,
        "note" => FileKind::Note,
        "sheet" => FileKind::Sheet,
        _ => FileKind::Other,
    }
}

fn format_size(bytes: u64) -> String {
    if bytes >= 1024 * 1024 {
        format!("{:.1} MB", bytes as f64 / (1024.0 * 1024.0))
    } else if bytes >= 1024 {
        format!("{} KB", bytes / 1024)
    } else {
        format!("{bytes} B")
    }
}

fn format_changed(modified: Option<SystemTime>) -> String {
    let Some(modified) = modified else {
        return "Unknown".to_string();
    };
    let Ok(age) = SystemTime::now().duration_since(modified) else {
        return "Just now".to_string();
    };
    let days = age.as_secs() / 86_400;
    if days == 0 {
        "Today".to_string()
    } else if days == 1 {
        "Yesterday".to_string()
    } else if days < 30 {
        format!("{days} days ago")
    } else {
        let _ = modified.duration_since(UNIX_EPOCH);
        format!("{} months ago", days / 30)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn indexes_and_searches_text_files() {
        let root = std::env::temp_dir().join("askpc-index-test");
        let files = root.join("files");
        let index_dir = root.join("index");
        let _ = fs::remove_dir_all(&root);
        fs::create_dir_all(files.join("node_modules")).unwrap();
        fs::write(files.join("invoice.txt"), "Invoice\nTotal price is Rs. 18,450\n").unwrap();
        fs::write(files.join(".env"), "SECRET=invoice total price\n").unwrap();
        fs::write(files.join("node_modules/skip.txt"), "invoice total price\n").unwrap();

        let index = SearchIndex::open_or_create(&index_dir).unwrap();
        let stats = index
            .index_folders(&[FolderConfig {
                path: files.to_string_lossy().into_owned(),
                enabled: true,
            }])
            .unwrap();
        assert_eq!(stats.files_indexed, 1);

        let hits = index.search("invoice total price", None, 10).unwrap();
        assert_eq!(hits.len(), 1);
        assert_eq!(hits[0].location, "Line 2");
        assert!(hits[0].snippet.contains("Total price"));
        let _ = fs::remove_dir_all(root);
    }
}
