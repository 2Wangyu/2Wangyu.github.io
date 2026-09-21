# Local Tool Center Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local five-tool application with three Excel converters, Bilibili/Douyin download, and local video transcription/summary while leaving the public blog tool section empty.

**Architecture:** A local Express server owns media parsing, downloads, uploads, and FFmpeg conversion. The browser reuses the existing tool UI and Excel modules, runs Whisper through a web worker, and summarizes the transcript with deterministic pure functions.

**Tech Stack:** Node.js ESM, Express, Multer, yt-dlp, FFmpeg, Transformers.js, vanilla HTML/CSS/JavaScript, Node test runner.

**Spec:** `docs/superpowers/specs/2026-09-21-local-tool-center-design.md`

## Global Constraints

- Listen only on `127.0.0.1:8787`.
- Accept only public Bilibili, b23.tv, Douyin, and v.douyin.com URLs.
- Do not support login cookies, member-only content, private content, or DRM bypass.
- Keep uploads, generated audio, and downloads on the local machine.
- Preserve the three existing Excel conversion behaviors.
- The public blog must not expose tool cards or a public tool-center link.

---

### Task 1: Project shell and tool registry

**Files:**
- Create: `D:/deskToop/日系/我/tool/package.json`
- Create: `D:/deskToop/日系/我/tool/public/index.html`
- Create: `D:/deskToop/日系/我/tool/public/assets/css/styles.css`
- Create: `D:/deskToop/日系/我/tool/public/assets/js/app.js`
- Create: `D:/deskToop/日系/我/tool/public/assets/js/tools/registry.js`
- Create: `D:/deskToop/日系/我/tool/tests/registry.test.js`

**Interfaces:**
- Produces: `TOOLS` containing exactly `pdf-to-excel`, `image-to-excel`, `word-to-excel`, `video-download`, and `video-summary`.

- [ ] Write a registry test asserting five unique tools and the two required groups.
- [ ] Run `node --test tests/registry.test.js` and observe failure because the project does not exist.
- [ ] Create the project shell by reusing the current tool-center layout and implement the registry.
- [ ] Run the focused test and confirm it passes.

### Task 2: Excel converters

**Files:**
- Create: `D:/deskToop/日系/我/tool/public/assets/js/tools/conversion/*`
- Create: `D:/deskToop/日系/我/tool/public/assets/js/tools/pdf-to-excel.js`
- Create: `D:/deskToop/日系/我/tool/public/assets/js/tools/image-to-excel.js`
- Create: `D:/deskToop/日系/我/tool/public/assets/js/tools/word-to-excel.js`
- Create: `D:/deskToop/日系/我/tool/tests/conversion.test.js`

**Interfaces:**
- Produces: three modules exporting `mount(root)` and the existing parsing helpers.

- [ ] Copy the existing conversion tests and run them against the new paths to observe missing-module failures.
- [ ] Copy the existing focused conversion modules and required vendor assets without the removed common tools.
- [ ] Run the conversion tests and confirm they pass.

### Task 3: URL validation and video metadata

**Files:**
- Create: `D:/deskToop/日系/我/tool/server/validation.js`
- Create: `D:/deskToop/日系/我/tool/server/video-service.js`
- Create: `D:/deskToop/日系/我/tool/tests/video-validation.test.js`

**Interfaces:**
- Produces: `parseSupportedVideoUrl(value) -> { url, platform }` and `createVideoService({ runYtDlp, ffmpegPath, paths })`.

- [ ] Test valid Bilibili/Douyin hosts and rejection of lookalike, unsupported, credentialed, and non-HTTPS URLs.
- [ ] Run the focused test and observe the missing implementation failure.
- [ ] Implement strict URL validation and a service that maps yt-dlp JSON into `{ title, platform, duration, thumbnail, qualities }`.
- [ ] Run focused tests and confirm they pass.

### Task 4: Download and audio preparation API

**Files:**
- Create: `D:/deskToop/日系/我/tool/server/app.js`
- Create: `D:/deskToop/日系/我/tool/server/index.js`
- Create: `D:/deskToop/日系/我/tool/tests/api.test.js`

**Interfaces:**
- Produces: `GET /api/health`, `POST /api/video/inspect`, `POST /api/video/download`, `POST /api/video/audio`, `POST /api/video/upload-audio`, and safe local file routes.

- [ ] Write injected-service API tests for validation errors, metadata success, download URL output, and upload rejection.
- [ ] Run tests and observe missing route failures.
- [ ] Implement Express routes, 1 GB Multer limits, generated IDs, safe paths, and normalized JSON errors.
- [ ] Run API tests and confirm they pass.

### Task 5: Download user interface

**Files:**
- Create: `D:/deskToop/日系/我/tool/public/assets/js/tools/video-download.js`
- Create: `D:/deskToop/日系/我/tool/public/assets/js/video-api.js`
- Create: `D:/deskToop/日系/我/tool/tests/video-api.test.js`

**Interfaces:**
- Produces: `inspectVideo(url)`, `downloadVideo(url, quality)`, and a `mount(root)` download workbench.

- [ ] Test request serialization and normalized error messages with an injected fetch function.
- [ ] Run the focused test and observe missing exports.
- [ ] Implement URL input, metadata card, quality selector, download action, and “下载并总结” handoff.
- [ ] Run focused tests and confirm they pass.

### Task 6: Local transcript summary

**Files:**
- Create: `D:/deskToop/日系/我/tool/public/assets/js/tools/summary.js`
- Create: `D:/deskToop/日系/我/tool/public/assets/js/tools/transcription-worker.js`
- Create: `D:/deskToop/日系/我/tool/public/assets/js/tools/video-summary.js`
- Create: `D:/deskToop/日系/我/tool/tests/summary.test.js`

**Interfaces:**
- Produces: `summarizeTranscript(text, options) -> { overview, keyPoints, wordCount }` and a worker protocol `{ type, progress?, text?, chunks?, error? }`.

- [ ] Test Chinese sentence splitting, duplicate removal, deterministic scoring, short input, and empty input.
- [ ] Run the focused test and observe missing implementation.
- [ ] Implement the pure summarizer, Whisper worker, link/upload modes, progress, retry, result, transcript, and copy actions.
- [ ] Run focused and full tests and confirm they pass.

### Task 7: Startup and public blog cleanup

**Files:**
- Create: `D:/deskToop/日系/我/tool/start.cmd`
- Create: `D:/deskToop/日系/我/tool/README.md`
- Modify: `D:/deskToop/日系/我/blog/index.html`
- Modify: `D:/deskToop/日系/我/blog/assets/js/app.js`
- Modify: `D:/deskToop/日系/我/blog/tools.html`
- Modify: `D:/deskToop/日系/我/blog/tests/structure.test.js`

**Interfaces:**
- Produces: double-click startup and a public blog with an empty tool section.

- [ ] Add a failing blog test asserting no public tool cards or tool-center link.
- [ ] Implement the empty public section and redirect the obsolete public tools page to `index.html#tools`.
- [ ] Add startup preflight, dependency installation guidance, local URL opening, and usage documentation.
- [ ] Run both projects' complete test suites.
- [ ] Start the local server, exercise the five-tool navigation, and verify the browser console is clean.
- [ ] Commit and push the public blog changes, then confirm the deployed page reflects the empty tool section.

