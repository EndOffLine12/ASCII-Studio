# Changelog

## Unreleased

- Added a Context field that uses the supplied words to render ASCII images and exports.

- Replaced live preview recording with frame-by-frame MP4 and WebM downloads for the selected trim, including speed changes and optional audio.
- Rounded all four corners of the video download button and format selector.

- Optimized the CPU renderer: reused buffers, canvas layers and scalar color channels.
- Added single-flight worker preview, stale-frame rejection and safe fallback.
- Added optional WebGL 2 glyph-atlas preview beta; recording and file exports retain Canvas 2D.

- Added custom video export target bitrate (1–100 Mb/s), 80 Mb/s preset, bilingual controls and validation.
- Kept 12 Mb/s as the default.

### Repository organization

- Moved generated pages to `dist/` and the build script to `scripts/`.
- Organized documentation and added contribution and issue templates.
- Preserved application source and visual README banner.

## Stage 2

- Added the animated local Copilot panel, FAQ assistance and editor context.
- Retained the validated settings bridge and standalone HTML build.
- See [Stage 2 test report](tests/STAGE2-RESULTS.md) for historical results.
