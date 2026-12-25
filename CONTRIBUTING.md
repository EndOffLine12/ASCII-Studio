# Contributing to ASCII Studio

Bug reports and feature proposals are welcome. Before copying, modifying or redistributing the source, obtain the applicable permission from the project owner; a formal source license has not yet been included.

## Development workflow

1. Discuss substantial changes in an issue first.
2. With permission, create a branch for a focused change.
3. Edit modules in `src/`, not generated HTML.
4. Run `node scripts/build.cjs` and `node scripts/build.cjs --check` from the repository root.
5. Run `node tests/regression.cjs` with `ASCII_BROWSER` pointing to a compatible Chromium executable if needed.
6. Include regenerated `dist/` files and describe tests and limitations in your pull request.

Preserve offline operation, initialization order, accessibility, Polish/English support and the existing visual identity. Do not commit credentials, private media or API keys. Avoid new dependencies unless discussed first.
