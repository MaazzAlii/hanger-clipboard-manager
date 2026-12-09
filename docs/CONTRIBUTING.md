# Contributing to HangerClipboard

Thank you for your interest in contributing!

## Development Workflow

1. Fork the repository and create a feature branch from `main`.
2. Install dependencies with `npm install`.
3. Make your changes and add/update tests in `tests/` (frontend) or `src-tauri/` (Rust).
4. Verify everything passes before opening a pull request:
   ```bash
   npm run lint
   npm test
   npm run build
   cd src-tauri && cargo test
   ```

## Code Style

- **TypeScript / React**: Strict mode enabled; use functional components, hooks, and Tailwind utility classes.
- **Rust**: Follow `rustfmt` and `clippy` defaults (`cargo clippy`).
- **Commits**: Use clear, concise commit messages describing the *why* and *what*.
