# Break testing

Step 5 checks the ways real computers break search tools.

Covered by automated tests:

- 2,001 files in one folder, then a timed search.
- Corrupted Word and PDF files.
- Binary data hiding in a text file.
- Urdu file names.
- Duplicate file content in two places.
- A file deleted after indexing no longer appears in results.
- A broken index folder is rebuilt instead of crashing.
- Empty and malformed search queries.
- Secret files and junk folders stay out of the index.
- Folder watcher detects new and removed files.

Still needs a real Windows check in Step 6:

- Locked files open in Word or Excel.
- Permission-denied folders.
- Very low RAM and an old spinning hard drive.
- OCR quality on real screenshots with Tesseract installed.
- Installer, start-with-Windows, and global hotkey behavior.
