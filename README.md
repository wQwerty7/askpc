# askpc

Google for your own PC, but private and offline.

You remember some words from a file, but you forget the file name. Type those
words into askpc and it finds the exact file, page or line, with a clear preview.

It searches inside PDFs, Word files, spreadsheets, notes, code, downloads, and
text inside screenshots.

## Why askpc

- **Private:** only folders you choose are read. No account. Nothing is sent to
  the cloud by default.
- **Offline:** search works with no internet.
- **Proof, not guesses:** every result shows the exact page, paragraph, or line.
- **Kind to old PCs:** Rust core, slow background scanning, pause controls, and
  an index you can delete at any time.
- **Safe defaults:** secret files such as `.env` and private keys are skipped.
  Junk folders such as `node_modules`, `target`, and `.git` are skipped too.

## Status

Version `0.1.0` production pack. Core search, readers, GUI, break tests, CI,
and Windows installer configuration are included.

Honest limits:

- Screenshot and scanned-PDF text needs Tesseract OCR installed.
- AI answers are off by default and need your own key before they can run.
- Windows installer and locked-file behavior still need a real Windows check
  before a public release.

## Run from source

Desktop app:

```bash
cd apps/desktop
npm install
npm run tauri dev
```

GUI preview only:

```bash
cd apps/desktop
npm install
npm run dev
```

Rust tests:

```bash
cargo test --workspace
```

## Commands

Exact Windows run, installer, GitHub publish, and release commands are in
`COMMANDS.md`.

## Project layout

- `crates/askpc-core` - types, settings, and safety rules
- `crates/askpc-parsers` - PDF, Word, spreadsheet, text, code, and OCR readers
- `crates/askpc-index` - folder scanning and Tantivy search index
- `apps/desktop` - Tauri desktop app and GUI
- `docs` - design rules, testing notes, parser template, and release steps

## Contributing

Small parser contributions are welcome. One file format at a time, with a test
fixture, is the easiest way to help. See `CONTRIBUTING.md`.

## License

MIT. See `LICENSE`.
