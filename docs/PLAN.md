# Build plan

## Rules

- Casual English everywhere.
- No group attribution anywhere.
- Attractive UI and UX.
- Low-end PC friendly.
- Private and offline by default.
- Stop after each step for approval.
- File size is not a limit. This is a serious project, so build it properly across many files.

## Steps

1. GUI part 1: design system, main window, search popup, result cards, filters, preview, empty states. Sample data only.
2. GUI part 2: first-run setup, folder picker, privacy screen, settings, indexing status, pause, delete index, hotkey setting, plain error messages, small-window polish.
3. Core logic: Rust workspace, folder scanning, Tantivy index, ranking, filters, file watcher, open file, open folder, saved settings. Skip junk and secret files by default.
4. Smart logic: PDF, Word, text, Markdown, and code readers. Screenshot and image text. Highlighted preview with page or line. Low-end mode. Optional AI answer off by default.
5. Break testing: huge folders, corrupted files, locked files, Urdu file names, deleted files during indexing, duplicates, no internet, low RAM, permission errors, broken index recovery, old PC speed.
6. Production: Windows installer, GitHub release, README demo, docs, license, contributor guide, parser template, easy first issues, automatic tests, version 0.1.0.
