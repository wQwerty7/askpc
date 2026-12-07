# Contributing

Thanks for helping make private PC search better.

## Easiest first contribution

Add one file-format reader. Examples: RTF, ODT, EPUB, HTML, or a code language
with better line handling.

Use `docs/PARSER_TEMPLATE.md`. Keep the change small:

1. One format only.
2. One small test fixture or generated test file.
3. Exact location labels, such as page, paragraph, or line.
4. No network calls.
5. No reading files outside the folders the user selected.

## Before opening a pull request

```bash
cargo test --workspace
cd apps/desktop
npm install
npm run build
```

## Rules that protect users

- Search must work offline.
- Secret files stay skipped by default.
- AI features stay off by default and need a clear warning before text is sent.
- Errors should be plain words a beginner can understand.
- Do not add tracking, accounts, or cloud upload by default.
