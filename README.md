<div align="center">

<img src="docs/media/hero.svg" alt="ASCII Studio — Turn pixels into characters. Shape them into art." width="100%">

![Stage 2](https://img.shields.io/badge/stage-02-7959cf?style=flat-square&labelColor=101317)
![JavaScript](https://img.shields.io/badge/JavaScript-native-63b5ff?style=flat-square&labelColor=101317)
![npm dependencies](https://img.shields.io/badge/npm_dependencies-0-45dfc3?style=flat-square&labelColor=101317)
![Platform](https://img.shields.io/badge/platform-Web-7959cf?style=flat-square&labelColor=101317)

[![Website](https://img.shields.io/badge/WEBSITE-LAUNCH_ASCII_STUDIO-45DFC3?style=for-the-badge&logo=githubpages&logoColor=white&labelColor=101317)](https://endoffline12.github.io/ASCII-Studio/)

[Getting started](#getting-started) · [Features](#features) · [Copilot](#ascii-copilot) · [Architecture](#architecture) · [Development](#development) · [FAQ](#faq) · [Polski](docs/README.pl.md)

</div>

---

ASCII Studio transforms images and video into customizable ASCII compositions. Its Dark Cosmic Arcade interface combines an interactive ASCII galaxy with real-time rendering controls, timeline editing, color grading and media export. The generated editor runs directly in a compatible browser, without an application server or an npm install.

## Features

| Workspace | Capabilities |
| --- | --- |
| ASCII rendering | Character-based rendering, font selection, worker preview and optional WebGL 2 beta |
| Color | Original, monochrome, phosphor, amber, RGB and gradient modes |
| Motion | Timeline trimming, playback and manual or preset speed ramps |
| Effects | Bloom and advanced visual adjustments |
| Audio | Import a separate file with volume, offset and fades |
| Export | TXT, PNG and frame-by-frame MP4 and WebM export; custom target bitrate 1–100 Mb/s |
| Cosmic interface | Animated ASCII galaxy, standalone wallpaper and bilingual FAQ |
| ASCII Copilot | Local contextual assistance and an animated liquid droplet launcher |

## Explore the studio

| Page | Purpose |
| --- | --- |
| [ASCII Studio Cosmos](dist/ASCII-Studio-Cosmos.html) | Main creative workspace |
| [ASCII FAQ](dist/ASCII-FAQ.html) | Standalone guide |
| [ASCII Milky Way](dist/ASCII-Milky-Way.html) | Standalone galaxy experience |

Download the repository to open these HTML files locally; GitHub's file viewer is not a live application preview.

## Getting started

### Run the studio

**[Launch ASCII Studio online](https://endoffline12.github.io/ASCII-Studio/)** — no download or installation required. For offline use:

1. Download and extract the repository using **Code → Download ZIP**.
2. Open `dist/ASCII-Studio-Cosmos.html` in Microsoft Edge or Google Chrome.
3. Import an image or video, adjust the rendering settings and export your composition.

No Node.js installation is required to use the generated HTML files.

### Build from source

Install [Node.js](https://nodejs.org/) and run the following from the project root:

```bash
node scripts/build.cjs
```

No `npm install` is needed. The build produces standalone HTML in `dist/` and a hosted build in `web/`, with separate CSS and JavaScript assets.

### Host on GitHub Pages

Select **Settings → Pages → Source → GitHub Actions**. The included Pages workflow builds and deploys `web/` on pushes to `main`. For local preview, run `python -m http.server 8000 --directory web` and open `http://localhost:8000`.

## Preview performance

In the editor, choose **Preview engine**:
- **Auto / Worker** (default): renders the built-in system-font preview off the main thread where supported, keeping only one frame in flight and discarding stale frames.
- **WebGL 2 (Beta)**: experimental GPU glyph atlas for supported characters and effects; falls back safely to the worker or Canvas 2D.
- **Canvas 2D**: synchronous reference renderer, also used automatically by custom or document-registered fonts, and diagnostics.

The optimized CPU renderer reuses buffers and avoids repeated canvas resizes and per-character allocations. All three modes retain the selected grid and output dimensions. PNG, TXT and video export use the reference Canvas 2D renderer. Browser and hardware performance affect preview FPS and export time.

For local diagnostics, call `ASCIIStudioPreview.snapshot()` in the browser console. Use `ASCIIStudioPerformance.start()` and `ASCIIStudioPerformance.stop()` for opt-in CPU render timings. Nothing is transmitted.

## Build an image from words

Enter a phrase in **Context**, next to **Characters**. Studio repeats those words in order across the image, colors the letters from the source and leaves dark regions blank. The same layout is used for preview, TXT, PNG and video export. Clear Context to return to the character ramp.

## Download a video clip

Set the In and Out points in **Advanced settings → Edit**. Choose **Download video**, select **MP4 · H.264** or **WebM · VP9**, then press **Download**. Studio renders the selected interval frame by frame at the chosen FPS, including speed ramps and any separately added audio. The live preview and display refresh rate are independent of this export. The source may have fewer frames than the export FPS, so consecutive output frames can show the same source frame.

The export uses the browser's WebCodecs encoders and a bundled copy of [Mediabunny 1.66.8](https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz), licensed under [MPL 2.0](src/vendor/mediabunny.LICENSE). Codec support depends on the browser and export settings. Long exports use more memory because the file is assembled locally before download.

## ASCII Copilot

Stage 2 introduces an organic, animated droplet that expands into a contextual assistant panel. It supports Polish and English, keyboard navigation, reduced motion and responsive layouts.

The current assistant searches the local FAQ, displays editor state and provides access to the existing image import workflow. Conversation history remains in the current tab's memory.

> [!NOTE]
> Copilot is currently a local assistant, not a connected AI model. It does not generate images or change editor parameters through the panel. No AI API or backend is connected.

### Settings bridge

The version 1 `window.ASCIIStudioSettings` interface exposes 62 permitted settings.

| Method | Purpose |
| --- | --- |
| `schema()` | Inspect allowed parameters, types and ranges |
| `snapshot()` | Read current settings and limited editor context |
| `propose(patch)` | Validate a proposed change without applying it |
| `apply(id)` | Apply an approved proposal and return a transaction |
| `discard(id)` | Discard a proposal |

Example for future integrations; apply only after explicit user approval:

```js
const settings = window.ASCIIStudioSettings;
const proposal = settings.propose({
  mode: "gradient",
  color0: "#447aff",
  color1: "#c07aff",
  color2: "#ff9fb9",
  bloom: 55
});
// Display proposal.changes and obtain user approval first.
const transaction = settings.apply(proposal.id);
```

The transaction's `before` snapshot can support a subsequent undo proposal. The bridge rejects unknown parameters, invalid ranges, stale proposals and changes during video export or timeline dragging. Source or audio changes invalidate prepared proposals. It does not execute model-generated code or transmit media.

Color identifiers: `original`, `mono`, `phosphor`, `amber`, `rgb`, `gradient`. Manual speed ramps use ordered `speedPoints` objects `{x,y}`, with normalized positions from 0 to 1, endpoints at 0 and 1, and speeds from 0.25× to 4×.

## Architecture

```mermaid
flowchart LR
    S[Studio modules] --> B[scripts/build.cjs]
    F[FAQ templates] --> B
    W[Wallpaper modules] --> B
    G[Shared guide and galaxy] --> B
    B --> H[Studio Cosmos HTML]
    B --> Q[FAQ HTML]
    B --> M[Milky Way HTML]
    H --> R[Browser runtime]
```

| Path | Responsibility |
| --- | --- |
| `src/studio/` | Editor, rendering, media, timeline, audio, video export and UI |
| `src/studio/order.json` | Explicit JavaScript concatenation order |
| `src/studio/settings-bridge.js` | Validated settings interface |
| `src/studio/copilot-panel.js` | Local assistant logic |
| `src/shared/` | Shared guide and galaxy artwork code |
| `src/faq/` | Standalone FAQ |
| `src/wallpaper/` | Standalone galaxy |
| `dist/` | Generated standalone HTML pages |
| `web/` | Hosted HTML, CSS and JavaScript build |
| `docs/` | Documentation and visual assets |
| `tests/` | Regression tests and baseline fixture |
| `scripts/build.cjs` | Dependency-free build script |

JavaScript is concatenated into a classic script to preserve `file://` compatibility and initialization order. CSS retains its existing cascade. Edit the source modules rather than generated HTML.

## Development

```bash
node scripts/build.cjs
node scripts/build.cjs --check
node tests/regression.cjs
node tests/bitrate-unit.cjs
node tests/preview-scheduler.cjs
```

The check verifies that generated files match the sources. Optional native Canvas2D parity tests: install `@napi-rs/canvas` locally and run `node tests/performance.cjs --verify-only` and `node tests/web-worker.cjs`. Real browser tests: use Playwright with Chromium and run `node tests/web-preview-smoke.cjs` and `node tests/bitrate-smoke.cjs`. These optional test packages are not runtime or build dependencies. Regression tests use a temporary browser profile and local HTTP server; set `ASCII_BROWSER` to select another compatible browser executable.

## Project status

The following results are reported in the bundled [Stage 2 test report](tests/STAGE2-RESULTS.md), dated December 25, 2026.

| Area | Reported result |
| --- | --- |
| Rendering and galaxy | Matching PNG hashes against v7 baseline |
| TXT and PNG export | Verified |
| Timeline and speed ramps | Matching baseline behavior |
| H.264 and VP9 | Short 720p samples with audio and video generated |
| Settings bridge | Validation and undo checks passed |
| Local Copilot | Panel, keyboard, FAQ and state checks passed |
| Mobile layout | 375 × 780 viewport inspected; physical iPhone not tested |

These results are not a guarantee of long-duration export stability, sustained 120 FPS or compatibility with every device.

## Roadmap

- [x] Modular source architecture and standalone build
- [x] Validated settings bridge
- [x] Local animated Copilot panel
- [ ] Connected AI model and secure backend
- [ ] User-approved AI editing and before/after previews
- [ ] Persistent operation history
- [ ] AI image generation and modification

## FAQ

**Do I need Node.js?** Only to rebuild the application from source, not to open the generated HTML.

**Do I need npm packages?** No. The current build has no npm dependencies.

**Does Copilot require an API key?** No. Stage 2 uses local assistance only.

**Where should I make changes?** In `src/`, then regenerate the HTML with `node scripts/build.cjs`.

**Can I export video?** Yes. Choose Download video after selecting your clip. H.264 MP4 and VP9 WebM are supported when the browser provides the corresponding encoders.

## Contributions and licensing

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines and [CHANGELOG.md](CHANGELOG.md) for release history. Bug reports, feature suggestions and proposed improvements are welcome. Include reproduction steps and browser information when reporting a problem.

A formal source license is not included in this archive. The intended direction is non-commercial community development; this statement is not a license grant. Do not assume permission for redistribution or commercial use without the applicable license or authorization.

## Contributors & Acknowledgements

- **EndOffLine12** — Creator, project owner and lead designer.
- **OpenAI — ChatGPT & Codex** — AI-assisted development, architecture, debugging and documentation.

ASCII Studio is independently developed with the assistance of OpenAI tools. It is not an official OpenAI product.

---

<div align="center">

**[/] ASCII STUDIO**

*Pixels. Characters. Motion.*

</div>
