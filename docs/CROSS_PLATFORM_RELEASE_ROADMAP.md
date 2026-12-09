# Cross-Platform Release Roadmap (macOS & Linux)

> **Status**: `.github/workflows/release.yml` and `.github/workflows/ci.yml` are configured for `macos-latest` (`aarch64-apple-darwin`, `x86_64-apple-darwin`) and `ubuntu-latest` (`.AppImage`, `.deb`), but **native macOS and Linux builds are not yet verified** until those GitHub Actions runners execute.

## macOS
- **Targets**: `aarch64-apple-darwin` (Apple Silicon), `x86_64-apple-darwin` (Intel)
- **Artifacts**: `.dmg`, `.app`
- **Next Steps**: Run `.github/workflows/release.yml` on `macos-latest`, verify Accessibility/clipboard permissions, and document unsigned-build Gatekeeper warnings unless Apple Developer signing/notarization credentials are configured.

## Linux
- **Targets**: `ubuntu-latest` (`x86_64`)
- **Artifacts**: `.AppImage`, `.deb`
- **Next Steps**: Run `.github/workflows/release.yml` on `ubuntu-latest`, verify `libwebkit2gtk-4.1-dev` / `libayatana-appindicator3-dev` dependencies, and test X11 vs Wayland clipboard/shortcut behavior.
