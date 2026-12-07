# Parser template

A parser turns one file into searchable lines with exact locations.

## Shape

```rust
fn extract_example(path: &Path) -> Result<ExtractedText, ParseError> {
    let lines = vec!["first searchable line".to_string()];
    Ok(from_lines(FileKind::Note, lines, "Line"))
}
```

## Checklist

- Return `ParseError::Invalid` with plain words for corrupted files.
- Never panic on bad input.
- Keep line order the same as the document.
- Location labels must match the line at the same index.
- Add a test with the smallest file that proves the reader works.
- Add a corrupted-file test when the format can be corrupted.
- Do not follow links, macros, scripts, or external resources inside documents.
