use askpc_core::FileKind;
use serde::{Deserialize, Serialize};
use std::fs;
use std::io::{self, Read};
use std::path::Path;
use std::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExtractedText {
    pub kind: FileKind,
    pub text: String,
    pub lines: Vec<String>,
    pub locations: Vec<String>,
}

#[derive(Debug)]
pub enum ParseError {
    Io(io::Error),
    Unsupported(FileKind),
    Binary,
    Invalid(String),
    OcrUnavailable,
}

impl std::fmt::Display for ParseError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Io(error) => write!(f, "{error}"),
            Self::Unsupported(kind) => write!(f, "{} reader is not available yet", kind.as_str()),
            Self::Binary => write!(f, "file looks binary"),
            Self::Invalid(message) => write!(f, "{message}"),
            Self::OcrUnavailable => write!(f, "OCR engine is not installed"),
        }
    }
}

impl std::error::Error for ParseError {}

impl From<io::Error> for ParseError {
    fn from(error: io::Error) -> Self {
        Self::Io(error)
    }
}

fn from_lines(kind: FileKind, lines: Vec<String>, location_prefix: &str) -> ExtractedText {
    let locations = (1..=lines.len())
        .map(|number| format!("{location_prefix} {number}"))
        .collect();
    let text = lines.join("\n");
    ExtractedText {
        kind,
        text,
        lines,
        locations,
    }
}

pub fn extract_text(path: &Path) -> Result<ExtractedText, ParseError> {
    let kind = FileKind::from_path(path);
    let ext = path
        .extension()
        .and_then(|value| value.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();
    match ext.as_str() {
        "pdf" => extract_pdf(path),
        "docx" => extract_docx(path),
        "xlsx" => extract_xlsx(path),
        "png" | "jpg" | "jpeg" | "webp" | "gif" | "bmp" => extract_image_ocr(path),
        _ => match kind {
            FileKind::Note | FileKind::Code | FileKind::Sheet => extract_plain(path, kind),
            _ => Err(ParseError::Unsupported(kind)),
        },
    }
}

fn extract_plain(path: &Path, kind: FileKind) -> Result<ExtractedText, ParseError> {
    let bytes = fs::read(path)?;
    if bytes.iter().take(4096).any(|byte| *byte == 0) {
        return Err(ParseError::Binary);
    }
    let text = String::from_utf8_lossy(&bytes).into_owned();
    let lines = text.lines().map(|line| line.to_string()).collect();
    Ok(from_lines(kind, lines, "Line"))
}

fn extract_pdf(path: &Path) -> Result<ExtractedText, ParseError> {
    let document = lopdf::Document::load(path)
        .map_err(|error| ParseError::Invalid(format!("Could not read PDF: {error}")))?;
    let mut lines = Vec::new();
    let mut locations = Vec::new();
    for (page_number, _) in document.get_pages() {
        let page_text = document.extract_text(&[page_number]).unwrap_or_default();
        for line in page_text.lines().map(str::trim).filter(|line| !line.is_empty()) {
            lines.push(line.to_string());
            locations.push(format!("Page {page_number}"));
        }
    }
    if lines.is_empty() {
        return Err(ParseError::Invalid(
            "PDF has no readable text. Scanned PDFs need OCR.".to_string(),
        ));
    }
    let text = lines.join("\n");
    Ok(ExtractedText {
        kind: FileKind::Pdf,
        text,
        lines,
        locations,
    })
}

fn read_zip_entry(path: &Path, entry_name: &str) -> Result<String, ParseError> {
    let file = fs::File::open(path)?;
    let mut archive = zip::ZipArchive::new(file)
        .map_err(|error| ParseError::Invalid(format!("Could not open Office file: {error}")))?;
    let mut entry = archive
        .by_name(entry_name)
        .map_err(|_| ParseError::Invalid(format!("Office file is missing {entry_name}")))?;
    let mut text = String::new();
    entry.read_to_string(&mut text)?;
    Ok(text)
}

fn xml_text_nodes(xml: &str, tag: &str) -> Vec<String> {
    let open = format!("<{tag}");
    let close = format!("</{tag}>");
    let mut values = Vec::new();
    let mut rest = xml;
    while let Some(start) = rest.find(&open) {
        let after_open = &rest[start..];
        let Some(content_start) = after_open.find('>') else {
            break;
        };
        let content = &after_open[content_start + 1..];
        let Some(end) = content.find(&close) else {
            break;
        };
        values.push(decode_xml(&content[..end]));
        rest = &content[end + close.len()..];
    }
    values
}

fn decode_xml(value: &str) -> String {
    value
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&apos;", "'")
        .replace("&amp;", "&")
}

fn extract_docx(path: &Path) -> Result<ExtractedText, ParseError> {
    let xml = read_zip_entry(path, "word/document.xml")?;
    let mut lines = Vec::new();
    for paragraph in xml.split("</w:p>") {
        let words = xml_text_nodes(paragraph, "w:t");
        if !words.is_empty() {
            lines.push(words.join(""));
        }
    }
    if lines.is_empty() {
        return Err(ParseError::Invalid("Word file has no readable text".to_string()));
    }
    Ok(from_lines(FileKind::Doc, lines, "Paragraph"))
}

fn extract_xlsx(path: &Path) -> Result<ExtractedText, ParseError> {
    let xml = read_zip_entry(path, "xl/sharedStrings.xml")?;
    let mut lines = Vec::new();
    for item in xml.split("</si>") {
        let words = xml_text_nodes(item, "t");
        if !words.is_empty() {
            lines.push(words.join(""));
        }
    }
    if lines.is_empty() {
        return Err(ParseError::Invalid("Spreadsheet has no readable text".to_string()));
    }
    Ok(from_lines(FileKind::Sheet, lines, "Cell text"))
}

fn extract_image_ocr(path: &Path) -> Result<ExtractedText, ParseError> {
    let output = Command::new("tesseract")
        .arg(path)
        .arg("stdout")
        .arg("--psm")
        .arg("6")
        .output()
        .map_err(|_| ParseError::OcrUnavailable)?;
    if !output.status.success() {
        return Err(ParseError::OcrUnavailable);
    }
    let text = String::from_utf8_lossy(&output.stdout).into_owned();
    let lines = text
        .lines()
        .map(str::trim)
        .filter(|line| !line.is_empty())
        .map(|line| line.to_string())
        .collect::<Vec<_>>();
    if lines.is_empty() {
        return Err(ParseError::Invalid("No text found in image".to_string()));
    }
    Ok(from_lines(FileKind::Image, lines, "Image line"))
}

pub fn preview_around(lines: &[String], match_index: usize, radius: usize) -> (Vec<String>, usize) {
    if lines.is_empty() {
        return (Vec::new(), 0);
    }
    let start = match_index.saturating_sub(radius);
    let end = (match_index + radius + 1).min(lines.len());
    (lines[start..end].to_vec(), match_index - start)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    fn write_zip(path: &Path, entry: &str, content: &str) {
        let file = fs::File::create(path).unwrap();
        let mut zip = zip::ZipWriter::new(file);
        zip.start_file(entry, zip::write::SimpleFileOptions::default())
            .unwrap();
        zip.write_all(content.as_bytes()).unwrap();
        zip.finish().unwrap();
    }

    #[test]
    fn extracts_text_and_preview() {
        let dir = std::env::temp_dir().join("askpc-parsers-test");
        fs::create_dir_all(&dir).unwrap();
        let path = dir.join("notes.md");
        fs::write(&path, "one\ninvoice total price\nthree\n").unwrap();
        let extracted = extract_text(&path).unwrap();
        assert_eq!(extracted.lines.len(), 3);
        let (preview, match_line) = preview_around(&extracted.lines, 1, 1);
        assert_eq!(preview[match_line], "invoice total price");
        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn extracts_docx_and_xlsx() {
        let dir = std::env::temp_dir().join("askpc-office-test");
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();

        let docx = dir.join("letter.docx");
        write_zip(
            &docx,
            "word/document.xml",
            "<w:document><w:body><w:p><w:r><w:t>Invoice total price</w:t></w:r></w:p></w:body></w:document>",
        );
        let extracted = extract_text(&docx).unwrap();
        assert_eq!(extracted.lines[0], "Invoice total price");
        assert_eq!(extracted.locations[0], "Paragraph 1");

        let xlsx = dir.join("budget.xlsx");
        write_zip(
            &xlsx,
            "xl/sharedStrings.xml",
            "<sst><si><t>Home budget</t></si><si><t>Electricity bill</t></si></sst>",
        );
        let extracted = extract_text(&xlsx).unwrap();
        assert_eq!(extracted.lines.len(), 2);
        let _ = fs::remove_dir_all(dir);
    }
}
