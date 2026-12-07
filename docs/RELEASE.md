# Release steps

Do not publish until the Windows check is done on a real PC.

## Before release

1. Run `cargo test --workspace`.
2. Run `npm run build` in `apps/desktop`.
3. Build the Tauri app on Windows.
4. Test the installer on a clean Windows user account.
5. Test locked Word and Excel files.
6. Test a permission-denied folder.
7. Test OCR with Tesseract installed.
8. Confirm the app works with internet disconnected.

## GitHub release

1. Create the public repository.
2. Push the source.
3. Tag `v0.1.0`.
4. Attach the Windows installer from the release workflow or a local Tauri build.
5. Write plain release notes: what it searches, privacy promise, OCR limit,
   and known issues.

## Good first issues to open

- Add an RTF reader.
- Add an ODT reader.
- Add an EPUB reader.
- Improve HTML text extraction.
- Add a parser test fixture for a new language.
- Translate setup text.
- Test on a low-RAM Windows PC and report timings.
