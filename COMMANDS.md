# Commands

Run these in PowerShell on Windows.

## Install tools once

```powershell
winget install Git.Git
winget install OpenJS.NodeJS.LTS
winget install Rustlang.Rustup
winget install GitHub.cli
```

Close PowerShell, open it again, then check:

```powershell
git --version
node --version
cargo --version
gh --version
```

Tauri on Windows also needs Microsoft C++ Build Tools and WebView2. Install
Build Tools from Microsoft if the Tauri build asks for a linker.

## Run askpc locally

Unzip the project, then:

```powershell
cd askpc
cargo test --workspace
cd apps\desktop
npm install
npm run tauri dev
```

GUI preview only, without the desktop window:

```powershell
cd askpc\apps\desktop
npm install
npm run dev
```

## Build the Windows installer

```powershell
cd askpc\apps\desktop
npm install
npm run tauri build
```

Installer files appear here:

```text
apps\desktop\src-tauri\target\release\bundle\msi\
apps\desktop\src-tauri\target\release\bundle\nsis\
```

## Publish to GitHub

First sign in:

```powershell
gh auth login
```

From the project root:

```powershell
cd askpc
git init
git add .
git commit -m "askpc v0.1.0"
git branch -M main
gh repo create wQwerty7/askpc --public --source=. --remote=origin --push
```

Later updates:

```powershell
git add .
git commit -m "describe the change"
git push
```

## Make a GitHub release

Build the installer first, then from the project root:

```powershell
git tag v0.1.0
git push origin v0.1.0
gh release create v0.1.0 apps\desktop\src-tauri\target\release\bundle\nsis\*.exe --title "askpc v0.1.0" --notes "Private offline search for your own PC."
```

The tag also starts the Windows release workflow in GitHub Actions.

## crates.io later

Do not publish crates yet. Path dependencies need version numbers first, and
the desktop app matters more than library crates right now.

When ready, publish in this order after adding versions to path dependencies:

```powershell
cargo publish -p askpc-core --dry-run
cargo publish -p askpc-parsers --dry-run
cargo publish -p askpc-index --dry-run
```
