# Release Notes


## Version 0.8.34 (2027-01-02) — Online Theme Preview Gallery

### Added
- Bilingual live gallery on the official website at `/themes` (Chinese) and `/en/themes` (English): 70 theme cards with responsive lazy-loaded iframe previews, search and light/dark filters, linked from both homepages.
- Card previews reuse the DSH preview route when configured via `?api=<base>` (`/preview?theme=<id>&mode=document&width=<w>`) and fall back to the existing static `demo/<id>.html` previews otherwise. The measured card width is clamped to 320–1600 and passed through the existing `width` parameter for mobile and desktop.
- Each card provides "Copy CSS" and "Import in DSH" actions; the CSS assets are published under `/themes/css/<id>.css` and the copied command is `/theme import https://colamd-themes.traesite.cn/themes/css/<id>.css`.
- DSH slash command `/theme import <url> [name]` downloads, validates, stores and applies a remote theme CSS through the same import pipeline as `POST /theme-import`, with readable errors for invalid URLs, HTTP failures, missing `:root`, unsafe CSS and built-in name conflicts.
- `scripts/build-themes-gallery.mjs` regenerates the bilingual pages, copies all contract theme CSS files and updates `sitemap.xml`.
- Tests: `tests/site-gallery.test.mjs` and new `/theme import` cases in `tests/dsh-commands.test.mjs`.

### Usage
```bash
# In a DSH session after the website copies the command for a theme:
/theme import https://colamd-themes.traesite.cn/themes/css/elegant.css

# Rebuild the static gallery from a website public directory:
node scripts/build-themes-gallery.mjs --public ./public --themes ./themes
```

### Notes
- The public static gallery needs no server-side storage: it uses static demo pages by default and switches to the DSH preview endpoint when an `api` base is supplied.
- Imported themes are written to `themes/custom/<id>.css` and automatically selected in `~/.colamd-themes/dsh-ui.json`.

### Verified
- `npm run build`; targeted gallery and DSH command tests pass; full suite and `npm run check:all` pass.

### Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.34
```

## Version 0.8.33 (2026-12-31) — Iconify Icon Inlining

### Added
- Inline `:icon-<collection>:<name>:` tokens (such as `:icon-material-symbols:home:`, `:icon-mdi:rocket-launch:`, `:icon-lucide:zap:`) directly in slide decks, documents, and DSH previews. Icons are fetched on demand from `api.iconify.design` and cached locally for offline reuse.
- Local cache defaults to `~/.colamd-themes/icons/` and can be customized with `--icon-cache <dir>` (or `COLAMD_ICON_CACHE`). Raw `currentColor` SVGs are cached and recolored per theme at export time, so changing themes never re-downloads icons.
- New `--icon-cache <dir>` and `--offline` flags on `export-slides`, `export-html`, `export-pdf`, `export-pptx`, batch `export`, and `ppt` (also accepted by `export-docx`). MCP `export_html`, `export_pdf`, `export_pptx`, `ppt`, and `export_slides` accept `offline` and `iconCache`; the DSH `/export` endpoint accepts `offline` and `iconCache` fields.
- Theme icon color token `--slide-icon-color` (defaults to `--link-color`) plus 1em icon sizing rules in `slides.css` and export CSS. Icon colors follow theme changes across HTML, PDF, and slide paper.
- One shared inline path across HTML, document PDF, 16:9 slide PDF, DSH live preview, fullscreen presentation, and DSH PDF export. In PPTX exports, standalone icon lines are rasterized and embedded as native PNG images (`ppt/media/*.png`), and inline icon tokens inside text are omitted cleanly.

### Usage

```bash
# Markdown contains :icon-mdi:rocket-launch: — export with any theme
cthemes export-slides report.slides.md -o report.pdf
# Offline export from the warmed local cache
cthemes export-slides report.slides.md --offline -o report.pdf
# Custom cache directory
cthemes ppt report.md --icon-cache ./assets/icons -t elegant
```

### Notes
- Malformed tokens (for example `:icon-mdi:Bad_Name:`), icons inside code blocks, inline code, comments, or YAML frontmatter, and unknown icons (HTTP 404) are left as literal text without failing the export.
- `--offline` never accesses the network. An offline cache miss or a network failure with no cached copy stops the export with a readable error before writing any output file, so no half-rendered artifacts are produced.
- SVG payloads are sanitized with the shared whitelist sanitizer: `<script>`, `<foreignObject>`, and `javascript:` payloads are rejected and event-handler attributes stripped.
- Tests: 13 new icon test cases; full suite and `npm run check:all` pass.

## Version 0.8.32 (2026-12-30) — Tagged PDF / PDF/UA Accessible Export

### Added
- `--tagged` on `export-pdf`, `export-slides`, `ppt`, batch `export` and `check-pdf`: emit a tagged (accessible) PDF with `/MarkInfo << /Marked true >>`, `/StructTreeRoot` and semantic structure (headings, paragraphs, lists, tables, links). Off by default; untagged exports stay on the existing pipeline.
- `src/tagged-pdf.ts`: `inspectPdfStructure()` walks the structure tree; `finalizeTaggedPdf()` normalizes `/MarkInfo`, `/StructTreeRoot`, `/Lang` (`zh-CN` for CJK content) and `/ViewerPreferences /DisplayDocTitle` with pdf-lib, and injects a Markdown-derived fallback structure tree when the host Chromium does not emit native tagging.
- `src/pdf-check.ts`: new PDF-07 rule (structure tags MUST when `--tagged` is expected; heading-level skips H1 → H3 are SHOULD). `check-pdf --json` now includes `tagged: true/false`.
- CLI / MCP / DSH passthrough: `--tagged` on CLI export commands; `tagged` on MCP `export_pdf` / `export_slides` / `ppt` / `check_pdf` / `export_document`; optional `tagged` parameter on DSH native `export_document`, `/export <format> --tagged`, and the `/export` HTTP payload.
- Tests: `tests/tagged-pdf.test.mjs` covers structure scanning, fallback injection and idempotency, PDF-07 MUST/SHOULD, and CLI flag exposure; `tests/dsh-tools.test.mjs` asserts the `tagged` schema field.
- README / README_CN, bilingual wiki `Exporting` and `CLI-Reference` pages, skill mirrors, and version metadata updated for 0.8.32.

### Notes
- Native tagging relies on Chromium's semantic DOM print; the pdf-lib fallback tree is a minimal safety net without per-glyph MCIDs. `--tagged` covers structure and metadata only — colour contrast, image alt text and complex slide reading order still need author review.

### Verified
- `npm run build:all`; `npm test` passes 68 / 68 cases; `npm run check:all` passes.

### Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.32
```

## Version 0.8.31 (2026-12-28) — DSH 0.3.0-rc.1 Host Window

### Changed
- `engines.dsh` widened from `>=0.3.0-rc.4 <0.4.0-0` to `>=0.3.0-rc.1 <0.4.0-0`. The `dsh-commands`, `dsh-tools`, `dsh-skill` and `dsh-host-webserver` host packages are byte-identical from `0.3.0-rc.1` through `0.3.0-rc.4`, and `dsh-base` loads `dsh-commands` / `dsh-tools` from `0.3.0-rc.1` onward, so slash commands and native tools work on `0.3.0-rc.1` / `0.3.0-rc.2` hosts as well; `0.2.x`, `0.3.0-alpha.1` and `0.4.0+` remain outside the window.
- The DSH compatibility test matrix now asserts `0.3.0-rc.1` … `0.3.0-rc.5` / stable `0.3.x` pass while `0.2.x`, `0.3.0-alpha.1`, and `0.4.0+` fail.
- README / README_CN, bilingual wiki `DSH-Plugin-and-MCP` pages, and ROADMAP updated for the `0.3.0-rc.1+` host window.

### Verified
- `npm test` passes 47 / 47 cases; `npm run check:all` and `npm run check:docs` pass.

### Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.31
```

## Version 0.8.30 (2026-12-28) — DSH Native Tools

### Added
- DSH host entry registers three model-callable native tools through an optional `ctx.tools.register(defineTool(...))` probe (not added to hard `inject`; older hosts without the service skip registration silently, and registration failures warn without breaking skills, HTTP routes, or slash commands).
- `list_themes` returns `{ ok, count, selected, themes: [{ id, title, tone, group }], message }` and renders a readable `id — title [tone/group]` list marking the current selection; optional `themesDir` overrides the catalog.
- `apply_theme` validates a required `id` against the catalog, persists the selection to `~/.colamd-themes/dsh-ui.json`, and returns `{ ok, id, title, tone, group, message }`; unknown ids return `ok: false` with a readable bilingual error.
- `export_document` takes `format` (`pdf` / `docx` / `pptx`), optional `mode` (`document` / `slides`, default `document`; `pptx` defaults to `slides`), `markdown`, and optional `title`; exports with the current theme into `~/.colamd-themes/exports/` and returns `{ ok, format, mode, theme, title, filename, path, message }`. `pptx` requires `slides`, `docx` requires `document`, and empty markdown or missing Chromium return `ok: false` with readable hints.
- Shared module `src/theme-agent-tools.ts` backs the DSH native tools, the `/theme` + `/export` slash commands, and the MCP server. The MCP server now exposes `list_themes` (shared implementation), `apply_theme`, and `export_document` (20 → 22 MCP tools).
- Tool schemas stay fixed (no theme list embedded) to preserve KV-cache prefixes. `@deepseek-ai/dsh-tools` is dynamically imported with an equivalent built-in schema compiler fallback when the host package is not resolvable from a profile install; ambient declarations live in `src/types/dsh-tools.d.ts`.
- Host requirement: native tools and slash commands need a DSH build exposing `ctx.tools` / `ctx.commands` (verified on `0.3.0-rc.4` / `0.3.0-rc.5`). `engines.dsh` is converged to `>=0.3.0-rc.4 <0.4.0-0`, so older hosts are rejected by the DSH install gate; hosts that lack the optional services still skip registration silently.
- `tests/dsh-tools.test.mjs`: registration, schema, disposer, and degradation cases; live `list_themes` / `apply_theme` / `export_document` execution; MCP stdio regression for 22 tools and shared tool calls.
- README / README_CN, bilingual wiki `DSH-Plugin-and-MCP` pages (new Native tools section), ROADMAP, version metadata, and lockfiles updated for 0.8.30.

### Changed
- `engines.dsh` narrowed from `>=0.2.0-rc <0.4.0-0` to `>=0.3.0-rc.4 <0.4.0-0`, converging the supported host window on the DSH builds that provide slash commands and native tools; `0.2.x`, `0.3.0-rc.3` and earlier are rejected by the install gate.

### Fixed
- Optional `commands` and `tools` services are resolved through Cordis's inject-free `ctx.get(name)` accessor instead of direct property reads. Reading a non-injected service directly throws `cannot get property "commands" without inject` on real Cordis hosts and aborted DSH Desktop startup; missing services now skip registration silently, and command registration is wrapped in the same fault-tolerant guard as tools.

### Verified
- `npm run build:all` passes; `npm test` passes 47 / 47 cases.
- `npm run check:all`, bilingual wiki sync (12 pairs), and package integrity checks (271 files packed) pass.
- Native tools return the live catalog, persist theme selection, and produce valid DOCX / PPTX archives; the MCP server exposes 22 tools sharing the same implementation.

### Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.30
```

## Version 0.8.29 (2026-12-27) — DSH Slash Commands

### Added
- DSH host entry registers `/theme` and `/export` slash commands through an optional `ctx.commands.register` probe (not added to hard `inject`; older hosts without the service skip command registration silently, and registration failures warn without breaking skills or HTTP routes).
- `/theme <id>` switches the current theme and persists the selection to `~/.colamd-themes/dsh-ui.json`; `/theme list` prints every catalog theme as `id — title` with the current selection marked; unknown ids and missing arguments return readable bilingual errors.
- `/export <pdf|docx|pptx|slides>` exports the most recently previewed/exported document (cached on the host from `/render`, `/present`, or `/export` requests) with the current theme into `~/.colamd-themes/exports/` and returns the output path. It reuses the `POST /export` pipeline: PDF pre-renders mermaid blocks, `pptx` maps to slide PPTX, and `slides` maps to the 16:9 slide PDF; missing documents, invalid formats, and Chromium-less PDF attempts return readable errors instead of throwing.
- The DSH web UI re-syncs `/selection` on window focus / visibility change, so `/theme` takes effect in an already-open window without a reload while local in-flight selection writes take precedence.
- Host requirement: slash commands need a DSH build exposing `ctx.commands` (verified on `0.3.0-rc.4` / `0.3.0-rc.5`); DSH `0.2.x` hosts remain installable and silently skip command registration while the UI, skill, and CLI keep working.
- `tests/dsh-commands.test.mjs`: command registration and metadata, legacy host / broken registry degradation, `/theme list`, `/theme` persistence, `/export` validation and missing-document errors, and DOCX/PPTX exports from a document cached through `/render`.
- README / README_CN, bilingual wiki `DSH-Plugin-and-MCP` pages, version metadata and lockfiles updated for 0.8.29.

### Verified
- `npm run build:all` passes; `npm test` passes 43 / 43 cases.
- `npm run check:all`, bilingual wiki sync, and package integrity checks pass.
- `/theme list` covers the live theme catalog; `/theme elegant` persists to the state file; DOCX/PPTX exports produce valid ZIP-based files; PDF export smoke-tested with Chromium or returns a readable hint when unavailable.

### Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.29
```

## Version 0.8.28 (2026-12-27) — DESIGN.md Bidirectional Bridge

### Added
- `export-design-md [theme]`: export any ColaMD theme (built-in, registered custom, or `.css` path) as a DESIGN.md file for AI coding agents — YAML frontmatter with all 27 live variables in `colors` / `typography` / `spacing` / `diagram` (`--pele-*` under `diagram`) plus generated prose (overview, tone, usage guidance, token reference and the ColaMD 2.8 contract constraints). Supports `-t/--theme`, `-o/--output`, `--spec-version` (default `2026-04`) and `--json`.
- `from-design-md <file.md>`: import a DESIGN.md as a ColaMD 2.8.5 contract theme; `extract <file.md>` auto-detects `.md`. Present tokens round-trip verbatim (CSS → DESIGN.md → CSS is lossless); missing tokens fall back to ColaMD defaults with warnings, and low-contrast palettes emit WCAG `CR-*` warnings.
- Shared token mapping module (`src/design-md.ts`) with `validateDesignMd` (`DESIGN-01`…`DESIGN-05`) plus `js-yaml` dependency.
- External extraction pipeline (`from-url` / `from-html` / `from-docx` / `from-pdf` / `extract`) now generates a sibling `<name>.design.md`, validates it, and generates the final CSS from those DESIGN.md tokens; `validate <file.design.md>` validates a DESIGN.md standalone.
- Pre-generated DESIGN.md collection under `design-md/` (60 contract themes in `themes/`, 12 built-in themes in `builtin/`), with `npm run design:md` to regenerate, `npm run check:design` to validate, and `npm run verify:design` to reverse every DESIGN.md into CSS and verify 27/27 live variables + 2.8.5 contract consistency (all included in `check:all`; `--out <dir>` writes reverse CSS files).
- MCP tools `export_design_md` and `extract_from_design_md` (18 → 20 tools); CLI / README / README_CN / wiki / skill mirrors synced.
- `tests/design-md.test.mjs`: variable coverage, three Chinese-font DESIGN.md fixtures passing `validate`, round-trip idempotency, missing-field fallback, invalid input errors, DESIGN.md compliance rules, external HTML pipeline, shipped collection freshness/validation and MCP tool registration.

### Verified
- `npm run build:all` passes; `npm test` passes 37 / 37 cases.
- All 72 `design-md/` files pass `npm run check:design` with 0 MUST / MUST_NOT failures; reverse-generating all 72 back to CSS via `npm run verify:design` matches 27/27 live variables on every file with 0 contract failures.
- All 60 shipped themes plus 12 built-in CSS files export to DESIGN.md with all 27 live variables; the three fixtures import with 0 MUST / MUST_NOT findings.
- Consistency and bilingual wiki sync checks pass.

### Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.28
```

## Version 0.8.27 (2026-12-26) — DSH 0.3.0-rc.4 / rc.5 Compatibility Matrix

### Added
- The DSH compatibility test matrix now explicitly covers the newest published DSH builds: `0.3.0-rc.4` (npm `latest`, 2026-12-17, Bash tool parameter compatibility) and `0.3.0-rc.5` (npm `next`, 2026-12-23, pwsh tool parameter compatibility + foreground-to-background status display). Both already pass the existing `engines.dsh` / peer window because they share the `0.3.0` tuple that `^0.3.0-alpha` already covers — no semver range relaxation was required.
- The matrix also pins the intentional rejection of `0.4.0-alpha.1` (npm `alpha`, 2026-12-23). That pre-release carries Cordis breaking changes (association-service separator `.` → `:`, `ctx.on()` / `ctx.once()` tightened to `EventOptions` objects), an Agent interface refactor (`AgentFactory.start`, removal of `agentCarrier` / `parentAgentOptionsForDelegation`, `agent/request-finish` replaces `agent/request-error`) and tool removals (`workflow`, Ralph, subagent structured-output protocol, `@deepseek-ai/dsh-agent-tool-presentation`). None of these touch the surface this plugin consumes (`ctx.skills.registerProvider`, `ctx.webServer.register`, `ctx.logger?.warn`), and the existing `try/catch` fault-tolerance degrades cleanly on future drift, so no source change was needed; the version stays excluded until the 0.4.0 line stabilises.

### Verified
- Semver matrix now asserts `0.2.0-rc.1`, `0.2.3-alpha.4`, `0.2.9-rc.1`, `0.3.0-alpha.1`, `0.3.0-rc.1` … `0.3.0-rc.5`, `0.3.0`, `0.3.9` pass and `0.1.9`, `0.4.0-alpha.1`, `0.4.0-0`, `0.4.0`, `1.0.0` fail.
- `npm test` passes 27 / 27 cases, including the updated DSH compatibility matrix.

### Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.27
```

## Version 0.8.26 (2026-12-19) — Automation, DOCX/PPTX CLI, Doctor & Live Preview

### Added
- `doctor` command with `--json`: checks Node >= 18, dist version stamp, ColaMD contract compatibility, Puppeteer Chromium, built-in theme fonts and config validity.
- `preview <input.md>` local live preview server: theme switcher toolbar, auto-refresh on file changes, loopback bind by default (`-p/--port`, `--host`, `-t/--theme`).
- `export-docx` / `export-pptx` CLI commands and matching `export_docx` / `export_pptx` MCP tools, reusing the shared OOXML writers with image embedding and table support.
- `npm test` (23 `node:test` cases) plus consistency/packaging guards: single-process 60-theme validation, docs/implementation consistency, release notes extraction and `npm pack` artifact checks.
- Tag-triggered GitHub Actions release workflow (`v*`): verify version/tag → build → test → contract/consistency/package checks → `npm publish --provenance` → GitHub Release from `RELEASENOTE.md`.

### Changed
- CI coverage extended to `develop` pushes, pull requests and `v*` tags; theme validation runs in one process and the slides fixture path is fixed.
- Theme CSS security policy adds `CSS-07` (no `@import`), `CSS-08` (unsafe URL protocols / `expression()` / `behavior`) and `CSS-09` (remote URLs outside `@font-face`), enforced on validation, custom theme resolution and DSH import while keeping existing Google Fonts `@font-face` rules.
- README tool list updated to 18 MCP tools with the new Office export tools and new CLI commands documented in both English and Chinese.

### Fixed
- `compareColamdVersions` now returns `0` for equal versions instead of `NaN`.

### Verified
- `npm run build:all` passes; `npm test` passes 23 / 23 cases.
- 60 / 60 themes pass the 2.8.5 contract; consistency and package integrity checks pass (193 files packed).
- Smoke-tested DOCX/PPTX exports, `doctor --json` and `preview` HTTP endpoints.

### Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.26
```

## Version 0.8.25 (2026-12-19) — ColaMD 2.8.5 Compatibility

### Changed
- Platform dependency raised to `@bytechain.cn/colamd@^2.8.5` and the supported-contract list now includes 2.8.5. The contract is unchanged (same 27 live / 18 dead variables, 78 hooks and 31 slide tokens), so existing themes keep working without rewrites.
- Upstream 2.8.5 modified no slide stylesheet; `src/templates/slides.css` stays byte-identical with upstream 2.8.5 (the repo still strips the first-line BOM).
- Reviewed the 2.8.5 editor changes (incremental paragraph layout, quote / list editing, table caret and bidi selection, first-paint theme boot): no selector consumed by the themes changed. Paragraph gaps inside quotes (`.cm-md-block-space`) now also carry `.cm-md-blockquote`, so the theme quote rail naturally continues across quote gaps.
- CLI help, MCP / DSH tool descriptions, contract messages and current wiki / skill docs now say 2.8.5; historical 2.8.3 / 2.8.4 change records are left untouched.

### Verified
- `npm run build` passes against `@bytechain.cn/colamd@2.8.5`.
- 60 / 60 themes validate against the 2.8.5 contract with no MUST / MUST_NOT violations, and `validate` reports contract 2.8.5 as exact.

### Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.25
```

## Version 0.8.24 (2026-12-15) — dsh Peer Window Widened

### Changed
- `@deepseek-ai/dsh-skill` now covers the 0.2.0-rc → 0.4.0 window. Prerelease lines stay enumerated (`^0.2.0-rc` … `^0.2.9-rc`, plus `^0.3.0-alpha`, which spans the 0.3.0 alpha, rc and stable releases) because semver accepts a prerelease version only when a comparator with the same patch tuple has a prerelease tag; `>=0.2.0 <0.4.0-0` adds every stable release from 0.2.0 up to the 0.4.0 line. `0.1.x` and `0.4.0+` remain out of scope.
- `README.md`, `README_CN.md`, `docs/wiki/DSH-Plugin-and-MCP.md` and its Chinese counterpart document the new window.

### Verified
- Semver matrix: `0.2.x-rc`, `0.3.0-alpha.1`, `0.3.0-rc`, stable `0.2.x` / `0.3.x` pass; `0.1.7-*`, `0.1.9`, `0.3.5-rc.1`, `0.4.0-rc.1` and `0.4.0` fail.

### Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.24
```

## Version 0.8.23 (2026-12-15) — ColaMD 2.8.4 Compatibility

### Changed
- Platform dependency raised to `@bytechain.cn/colamd@^2.8.4` and the supported-contract list now includes 2.8.4. The contract is unchanged (same live / dead variables, hooks and 31 slide tokens), so existing themes keep working without rewrites.
- `src/templates/slides.css` is byte-identical with upstream 2.8.4 again: `section` pages are flex-centered in the presenting view and the print pass zeroes the page-start padding for cover / section / closing only.
- DSH slide preview now centers every printed page like the presenting view, matching the platform spacer (previously only cover / closing were centered).
- Removed the fixed-pixel centering compensations that six themes carried for 2.8.3 — `cartesian`, `dashi-theme01-replica`, `dashi-theme03-replica`, `pink-script`, `soft-editorial` and `grove`. Those offsets now stack on the per-page export spacer and push section / chapter / statement / quote pages below the optical centre. The 2.8.4 app renderer supplies that spacer; this package's CLI/headless export uses colamd's `dist/lib` entry whose bundled renderer still carries the 2.8.3 rule (spacer only for cover / closing, no section page-start print padding reset). `src/renderer.ts` now installs a print-time compatibility layer that resets the section page-start padding and adds the same per-page spacer before the PDF pass, clearing it on retry and exit. Presenting still only flex-centers container-level pages, so presenting and print geometry is not universally identical.
- Documented the new rule in `docs/slide-theme-replication.md` (§6-10 / §6-16 / §6-18): the export spacer centers **every** page, so fixed-pixel export offsets are no longer an acceptable way to fake centering, and page-start `::before` stays reserved for the platform spacer.
- CLI help, MCP / DSH tool descriptions, contract messages and current wiki / skill docs now say 2.8.4; historical 2.8.3 change records are left untouched.

### Fixed
- `mat`: document heading margins (`h1 1.6em` / `h2 1.5em`) no longer leak into slide page titles. They resolved against the title's own font size (≈396 px on the 8.86em cover) and, inside the centred block, pushed cover / section / closing content below the optical centre; the slide page-title rule now pins `margin-top: 0`.
- `dashi-theme03-replica`: dropped five unused `--slide-*` declarations (`--slide-lead-color`, `--slide-kicker-weight`, `--slide-kicker-color`, `--slide-listmark-color`, `--slide-listmark-font`). The values live in the layout rules already, and the dead tokens only raised SLIDE-01 warnings.
- `academic-style`: its document heading rhythm is padding-based (`h1 1.2em/0.8em`, `h2 0.9em/0.45em`) and leaked into slide page titles. A slide-only section now zeroes that padding in both scopes; the document look is untouched and the cover asymmetry drops from ~155 px to under 60 px.
- `pink-script`: the export-side giant quote mark moved from the quote page's `page-start::before` (reserved for the platform spacer) to the quoting line's `blockquote::before`; presenting keeps its existing `page-start::before` rule. Quote pages now center correctly in CLI export while keeping the mark in the left column.

### Verified
- 60 / 60 themes validate against the 2.8.4 contract with no MUST / MUST_NOT violations.
- 21-page 16:9 exports with `cartesian` and `dashi-theme03-replica` produce 1440×810 pt sheets and empty issue lists.
- 6-page CLI export probes across the six modified themes center every page, and the pink-script quote page was checked visually after moving the mark; the print-time compatibility styles are removed after export.

### Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.23
```

## Version 0.8.22 (2026-12-09) — dsh.so Risk Badge in the README

### Changed
- Added the dsh.so risk badge to `README.md` and `README_CN.md`: the badge image (`https://cdn.dsh.so/badge/colamd-themes.svg`) links to <https://www.dsh.so/artifact/colamd-themes/?ref=badge> and shows automated security-scan and install-detection status.
- Added a note in both READMEs clarifying that dsh.so is an independent community project with no affiliation or endorsement relationship with DeepSeek AI, that the badge is maintained by dsh.so, and that the embedded link carries a `?ref=badge` attribution parameter.

### Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.22
```

## Version 0.8.21 (2026-12-09) — Package Discovery & Repository Metadata

### Changed
- Refreshed the npm description and keywords for discovery: `dsh-market`, `deepseek`, `markdown-theme`, `css-theme`, `markdown-to-pptx`, `slides`, `presentation`, `ppt`, `pdf-export`.
- `homepage` now points to <https://colamd-themes.traesite.cn/>; added `author`, `engines` (`node >=18`) and `publishConfig.access: public`.
- Added the MIT `LICENSE` file to the repository so GitHub recognises the license declared by npm.

### Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.21
```

## Version 0.8.20 (2026-12-09) — Security Hardening, Export Correctness & DSH Slides Parity 🔒

### 🔒 Security
- `from-url` and DSH remote asset fetching now validate **every redirect hop** against a shared private-address guard (`src/net-guard.ts`) — a public URL can no longer bounce into link-local metadata endpoints, and downloads abort past the byte cap instead of buffering whole responses.
- Preview image inlining checks magic bytes: only real images (PNG / JPEG / GIF / WEBP / BMP / AVIF / ICO / SVG) become data URLs, closing an arbitrary-file-read chain.
- Generated theme CSS sanitizes names, font stacks (including `seedTypography.*`) and header comments against newline / comment / closure escapes; the generator now **refuses contract-violating themes** unless you pass `--force`.

### 🖥️ DSH slides — fullscreen parity with the ColaMD app
- Fullscreen presentation now scales like the app: fluid full-window pages (no paper zoom) with the base font derived from the actual screen resolution (`round(clamp(24 × min(w/1440, h/900), 20, 44))`), and theme slide size tokens no longer enter the fullscreen surface — the upstream ladder (cover 6.8em, page title 4.2em) renders, matching the app.
- Table layout pages stretch across the full type area again; the table look (dark bold left-aligned header, zebra rows, no borders) matches the app on the real `<table>` DOM.
- Mermaid diagrams keep their theme colors: pele's root-level custom property mapping survives the HTML sanitizer (`style` attributes are allowed inside `<svg>` subtrees only — document-level `<style>` stays blocked).
- The sidebar preview hoists theme `@font-face` rules to the host document, so web fonts render there exactly as in fullscreen and exports; full-bleed page backgrounds follow the active page instead of tinting the whole stage.

### 🐛 Fixed
- Deck markdown with a YAML frontmatter validates and exports correctly (no bogus SLIDES-01; deck chrome and pagination stay intact).
- `validate` survives non-hex seed colors (reports CSS-06); extraction failures are visible in pipes (`ok: false`, exit 1) instead of silent success with exit code 0.
- Exports: KaTeX font stripping no longer eats theme fonts; a failed renderer startup no longer leaks a browser plus a local HTTP server; output paths never overwrite the source file (use `-o`); PDF checks decode UTF-8 safely and time out after 60 s instead of hanging.
- Exit codes are semantic again: missing input → 1, unknown theme → 2, unexpected → 99.

### ♻️ Changed
- `~/.colamd-themes/config.json` writes are file-locked and prototype-pollution safe; `colamd-allow:` waivers parse from the file header only.
- DSH picker: stale catalog responses are dropped, the import button recovers from failures, and plugin cleanup closes overlays / timers / observers.
- MCP server caps child output (1 MB), kills wedged exports after 10 minutes, and reports its real package version.

> Full per-change detail with audit notes: [docs/code-review-remediation.md](docs/code-review-remediation.md).

### 📦 Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.20
```

## Version 0.8.16 (2026-12-08) — Third-Party Theme Import in the DSH Picker 🎨

### ✨ Added — import your own CSS themes
- The DSH theme panel footer now has an **Import theme** button: pick one or more local `.css` files and they are copied into the package's `themes/custom/`, appear in the grid immediately with an “Imported” badge (default thumbnail), and work across preview, fullscreen and every export format — no rebuild, no CLI round-trip.
- The picker gains an **Imported** group filter; imported themes are listed ahead of the bundled ones, and the `×` on a card removes one (the current selection falls back to the default theme).
- Host routes `POST /api/bytechain/colamd-themes/theme-import` (`{ name?, css }`, 1 MB) and `POST …/theme-remove` (`{ theme }`); the nested `/themes/import` and `/themes/remove` paths stay as aliases. Unparseable CSS or a stylesheet without `:root` is rejected; contract drift (dead variables, `pt` units) only comes back as `warnings`, so older third-party themes still import.

### 📦 Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.16
```

## Version 0.8.15 (2026-12-06) — ColaMD 2.8.3 Sync; Four New Slide Layouts 🎬

### ✨ Added — chapter / statement / stat / table layouts
- `src/templates/slides.css` now mirrors upstream ColaMD-extend 2.8.3: `chapter` (`#` divider, centred while presenting), `statement` (`##` claim), `stat` (single hero figure) and `table` (full-page table). The table layout targets the inline-editor BlockWrapper DOM (`.cm-md-table-widget` / `.cm-md-table-row` / `.cm-md-table-cell`) with `:has(.cm-md-slide-table)` on the paper flow and `#editor[data-slide-layout="table"]` while presenting.
- `to-slides` infers the four layouts from content structure and emits the matching `<!-- slide: … -->` directives; SLIDES-07 contracts cover them.

### 📝 Changed — 2.8.3 contract
- `SUPPORTED_CONTRACT` is `2.8.3`; `SUPPORTED_CONTRACTS` accepts `2.8.0`–`2.8.3` (identical 27-live / 18-dead variable set); the dependency is bumped to `@bytechain.cn/colamd@^2.8.3`.
- The DSH sidebar preview renders real `<table>` cells, so a `[data-slide-layout="table"]` supplement colours headers and zebra rows to match the app; `themes/dashi-theme01-replica.css` §8.4 table selectors now cover all three DOMs.
- Skills (`SKILL.md` + its seven host mirrors), README / README_CN and the replication methodology now document fifteen built-in layouts.

### 📦 Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.15
```

## Version 0.8.14 (2026-12-05) — Inline HTML in Previews; Images in Word & PowerPoint 🖼️

### ✨ Added — inline HTML in the DSH preview and PDF export
- `renderInline` restores a whitelist of inline tags (`img`, `br`, `sub`, `sup`, `code`, `kbd`, `b`, `i`, `strong`, `em`, `s`, `del`, `u`, `small`, `mark`, `span`, `a`) with per-tag attribute allowlists. README hero and 69-theme gallery tables now render `<img …><br><sub><code>…` as real images in the sidebar preview and printed PDF instead of literal tags. `style`, `on*` handlers and script URLs are dropped; tags inside inline/fenced code stay escaped.

### ✨ Added — images embed in Word (.docx) and PowerPoint (.pptx) exports
- `loadImageAsset()` resolves `data:`, `http(s)`, `file:` and local relative sources (including `../` and `<…>` paths) against the document base and reads PNG / JPEG / GIF dimensions from headers; remote downloads use a ColaMD UA, 15 s timeout and 24 MB cap.
- Word writes `word/media/*`, image relationships, content-type defaults and centred `wp:inline` drawings; table-cell images scale to the column width.
- PowerPoint writes `ppt/media/*`, per-slide image relationships and `p:pic` shapes; image-only pages fill the body, mixed pages keep the image above captions/code.
- `toDocBlocks()` / `toPptxSlides()` load images from Markdown image paragraphs, bare `<img>` HTML blocks and table cells, falling back to `[alt]` / `[image]` when a file cannot be read.

### 📦 Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.14
```

## Version 0.8.13 (2026-12-05) — Resource-Based Image Bases in the DSH Preview; Official Website 🔗

### 🐛 Fixed — local relative images resolve from the resource address
- The sidebar document slot only receives `resourceAddress` (a `dsh-resource://file/…` address), never `absolutePath`. The old `documentBase()` fell through to the address and `/render` turned `./images/x.png` into an unloadable `dsh-resource://` URL. `documentBaseFromResource()` (in `client/client.js`) now calls `useResource(resourceAddress)` and forwards the real `absolutePath` — falling back to `documentBase()` when the snapshot has none — matching how the host's own markdown body resolves images.
- `dsh-resource://` file addresses also resolve server-side: `fileAddressPath()` in `src/dsh-assets.ts` decodes `dsh-resource://file/absolute/…` into a filesystem path so `localBaseDir()` can inline local images even when the client sends the raw address. Session-scoped addresses stay unresolved and are left untouched rather than rewritten into a broken URL.

### 📝 Changed — documentation
- README / README_CN now link the project's official website: <https://colamd-themes.traesite.cn/>
- A language switch (English | 中文) is added to the top of both README files.

### 📦 Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.13
```

## Version 0.8.12 (2026-12-04) — Local Images Resolve Against the Document 🖼️

### 🐛 Fixed — relative images in the DSH preview
- `![](assets/whiteboard.jpg)` no longer 404s in the sidebar preview, fullscreen window or PDF export. A new `src/dsh-assets.ts` pass resolves relative `<img src>` against the open document's address (`props.absolutePath` / `props.resourceAddress`, forwarded by the client) and inlines the file as a data URL — the same "keep the path in Markdown, resolve at render time" approach as the ColaMD desktop app.
- `/render`, `/present` and `/export` accept a `base` field, and the PDF export chain applies the same resolution before printing. Absolute paths, `file://` sources and `http(s)` document bases are supported; remote image URLs, `data:` and `blob:` are left untouched. Local files are capped at 24 MiB and cached in-process by size + mtime.
- Image-only paragraphs (including a page lead that is just an image) now carry the `cm-md-image` class, so `figure` pages render the photo as the 70% centered block instead of its natural thumbnail size.

### ♻️ Changed — documentation
- README / README_CN document the relative-image behavior in the DSH plugin section.

### 📦 Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.12
```

## Version 0.8.11 (2026-12-01) — Slide Titles Keep Their Theme Voice; pink-script-dark Font Cleanup 🔤

### 🐛 Fixed — sidebar slide titles restore the theme's declared title font
- The 0.8.10 preview rewrite forced slide titles through the document font chain (`var(--font-heading, var(--font-body, …))`), which erased each theme's display voice in the DSH sidebar. `adaptSlidesCss` now preserves the theme's declared `--slide-title-font` as-is — the sidebar matches CLI export and the ColaMD app's presenting view again.

### 🎨 Changed — pink-script-dark fonts follow the broadside conventions
- **Broadside-style title voice**: Latin titles on Barlow 700 (5-weight webfont mirror), CJK titles fall through LXGW WenKai → KaiTi → Noto Serif SC → Songti. KaiTi is written explicitly into `--slide-title-font` because the DSH sidebar is a shadow DOM where `@font-face local()` alias families don't resolve — so sidebar / export / presenting all land on the same face.
- **Bilingual split via alias families** (broadside's `local()` + `unicode-range` pattern), renamed for this theme: `PinkScript Latin`, `PinkScript Mono`, `PinkScript Serif CJK`, `PinkScript Title CJK`.
- **Redundancy removed**: 7 IBM Plex Mono webfont mirrors dropped (the mono voice is JetBrains Mono; the Plex mirror was a broadside leftover) and four overlapping comment blocks merged into one — `@font-face` blocks went from 19 to 12. Quote serif stacks are consolidated into `--slide-serif`. The theme still validates clean against the 2.8.2 contract.

### 📦 Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.11
```

## Version 0.8.10 (2026-11-30) — Diagrams Render in DSH Preview; Titles Follow the Document Font 🎨

### ✨ Added — mermaid diagrams and inline SVG render in the DSH preview
- Documents with ` ```mermaid ` fences and inline SVG figures no longer show escaped source in the DSH document preview. Block-level HTML (`<div>` / `<svg>` starting lines, consumed until a blank line) is passed through unescaped in both document and slide modes.
- Mermaid fences are rendered to SVG by **Pele** (`pele/lazy` — the same engine the ColaMD app uses, zero transitive dependencies) via a new pre-render pass wired into the `/render` (document + slides) and `/present` routes. Lazy-loaded (no cost for documents without mermaid), cached per source across paths (LRU, 64 entries), and failures keep the original fence. A ` ```mermaid ` sample inside a ```` ```markdown ```` nested fence is display syntax and is left untouched.

### ♻️ Changed — slide titles follow the document font in the DSH preview
- `adaptSlidesCss` rewrites every `--slide-title-font` declaration (including theme `:root` blocks) to `var(--font-heading, var(--font-body, var(--slide-serif)))`, so slide titles resolve through the same font chain as document titles. The 0.8.8 `var(--font-body)` CJK-fallback injection is removed — it kept Latin on the theme's display face (e.g. DM Serif Display in the pink-script themes) while CJK fell to the body font, a mix that never matched either surface.
- Theme CSS files are untouched: CLI export and ColaMD app presenting keep each theme's own title font; only the DSH preview surface is unified.

### 📦 Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.10
```

## Version 0.8.9 (2026-11-29) — Nested-Fence OOM Crash Fix 🚑

### 🐛 Fixed — no more heap out of memory on documents with nested fences
- Opening a Markdown file that uses a four-backtick fence (```` ```markdown ```` wrapping a ```mermaid sample — the classic "show the fence syntax inside a fence" pattern) crashed the DSH host with `JavaScript heap out of memory` within seconds. The document preview parser's fence regex ```` /^\s*(```|~~~)\s*([\w+#.-]*)\s*$/ ```` rejects the four-backtick line, which then fell into the paragraph branch; `startsBlock()` returns true for lines starting with ``` so the paragraph loop exited immediately without advancing the cursor, and the outer loop pushed empty paragraphs forever.
- `parseBlocksLines` now matches fence markers as full runs of repeated characters (```` /^\s*(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/ ````) and closes on the captured marker — an inner ```mermaid fence no longer terminates a ````markdown block early, so nested fences parse as a single code block.
- The paragraph branch is a do-while now: any line not claimed by another branch is consumed as a one-line paragraph, so parsing terminates on any input.
- Verified: `academic-demo.md` (24KB) completes all five preview render paths in ≤18ms; regression-tested nested fences, plain fences and unclosed fences.
- `themes/pink-script.css` and `pink-script-dark.css` reverted to the pre-`9292add` title font stacks (`"DM Serif Display", "Noto Serif SC", …`) — slide titles use the themes' intended CJK serif again for CLI export and app presenting. The DSH preview layer still injects `var(--font-body)` into serif-ending title stacks; that will be addressed in a follow-up release.

### 📦 Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.9
```

## Version 0.8.8 (2026-11-29) — CJK Title Fallback Reaches the Body Font 🎯

### 🐛 Fixed — Chinese slide titles now match the body font
- 0.8.7 inserted `var(--font-body, sans-serif)` before the trailing `serif`, which did nothing on machines with Noto Serif SC / Songti SC installed. `slideTitleCjkFallback` now parses the font stack and inserts it **before the first CJK serif family**, so Chinese titles use the document body font (Noto Sans SC / PingFang / Microsoft YaHei) while Latin keeps the theme's display face; themes that intentionally put a CJK serif first are left untouched.
- `themes/pink-script-dark.css` and `pink-script.css` moved the fallback to the same position.
- Verified with CDP `CSS.getPlatformFontsForNode`: Chinese → Noto Sans SC, Latin → DM Serif Display.

### ♻️ Changed — documentation aligned
- README / README_CN, the replication guide, the themes README, skill sources and generated copies, and FS-09 now describe the new insertion point.
- `mcp-server/package.json`, `mcp-server/package-lock.json`, `docs/promo.md` and `docs/tech-docs.slides.md` are unified at `0.8.8`.

### 📦 Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.8
```

## Version 0.8.7 (2026-11-29) — DSH Runtime Guards & CJK Title Fallback 🛡️

### 🛡️ Added — runtime asset guards
- `scripts/check-dist-assets.js` runs at the end of `npm run build` (and therefore `prepack`): `dist/dsh-plugin.js`, `dist/dsh-preview.js` and `dist/templates/slides.css` must exist and be non-empty, otherwise the build exits 1.
- `loadUpstreamSlidesCss()` no longer swallows a missing `dist/templates/slides.css`: it logs the resolved path plus the `npm run build` hint and keeps rendering with the fallback styles.

### 🐛 Fixed — Chinese slide titles match the document font
- Serif `--slide-title-font` stacks now get `var(--font-body, sans-serif)` inserted before the generic `serif` (`slideTitleCjkFallback`). On Windows, where Noto Serif SC / Songti SC are usually absent, Chinese titles fall back to the document body font instead of SimSun, while Latin keeps the theme's display face.
- `DECK_CSS` adds `.ct-stage .cm-md-page-title { font-family: var(--slide-title-font, var(--font-body, sans-serif)); }`, so a missing `slides.css` or an unresolved token can no longer drop page titles to the browser default serif.
- `themes/pink-script-dark.css` now carries the same `var(--font-body)` fallback, keeping the reference theme aligned with the DSH policy outside the plugin as well.

### ♻️ Changed — small DSH fixes and version sync
- Slide PDF printing dropped the ineffective `width` / `height` options; the sheet is defined by `@page 1920×1080` plus `preferCSSPageSize`.
- `/preview` cache keys now include `width`; the client gained the missing `presentFallback` strings; export fallback filenames use `targetMode`.
- Theme catalog in-flight dedup is scoped per directory instead of globally.
- `mcp-server/package.json` and `mcp-server/package-lock.json` are unified at `0.8.7`, and `docs/tech-docs.slides.md` carries the same version.

### 📦 Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.7
```

## Version 0.8.6 (2026-11-28) — Comments Stripped on Export Only, Export Menu Tokens 🧹

### 🎨 Changed — comments stay visible while you write
- `parseBlocks()` gained a `{ stripComments }` option, and `renderMarkdown()` forwards it.
- Document previews and the present window keep `<!-- … -->` visible, matching the ColaMD-extend editor.
- Only exports remove them: A4 PDF through `PreviewOptions.stripComments`, Word through `parseBlocks(markdown, { stripComments: true })`. Slide directives and fenced code are untouched.

### 🐛 Fixed — export menu and built-in theme groups
- `.ct-doc-bar` and `.ct-export-menu` now inherit the `--dsw-alias-*` tokens, and menu items use `currentColor`, so the export menu matches light, dark and high-contrast themes instead of carrying a hard-coded surface.
- Theme catalog responses include `group`, so built-in theme categories reach the client.

### 📦 Install
```bash
npm install @bytechain.cn/colamd-themes@0.8.6
```

## Version 0.8.5 (2026-11-28) — 33 Template Themes Aligned with 2.8.0 🎨

Every theme that mirrors a template in `beautiful-html-templates` was rebuilt page by page against that template and re-verified on the 2.8.0 paper.

### 🎨 Changed — theme fidelity and the 2.8.0 print contract

- **Presenter and export selectors now share one shape** — a role class and a layout class sit on the same line element, so rules read `.cm-md-slide-x.cm-md-role`; on the export side they also carry `body.slides-printing #editor .cm-content`, which outranks the 1.6.1 page-title default (`docs/slide-theme-replication.md`, §6-8 and §6-21). The old descendant selectors never matched in the presenter and the old export rules lost the cascade, which is why page titles sat at the 81px fallback
- **Deck-wide fills became per-page canvases** — a `body.slides-printing:has(...)` chain matches the whole deck at once, so a single such page painted every sheet. Themes now fill the row and draw the paper in a `page-start::after` box of 1920×1080 (§6-16, §6-17). This removes the all-black retro-zine export, the all-peach daisy-days deck, the all-green creative-mode deck and the per-line green/pink bars in editorial-forest
- **`themes/pink-script.css` gained its own SECTION 1.6** — 318 → 1068 lines in sixteen blocks: the 28px base on both scopes, eleven layouts (cover / section / agenda / kpi / timeline / steps / matrix / two-col / figure / quote / closing) plus deck chrome and foot. Measured: cover title 301.6px, agenda 236.9px
- **Ordered-list ink inherits again** — the platform colours an inner token span, so a theme that only coloured `.cm-md-listmark` lost its numbers on dark or coloured registers (signal 1.16, stencil-tablet 1.06, editorial-forest 1.77). All 33 themes now carry one `color: inherit` rule covering both `.cm-md-listmark` and `.cm-md-li-bullet`
- Dead selectors were removed per theme: `[data-slide-layout]` on the print side, `~ *` ink leaks, `th` / `td` (real cells are `.cm-md-table-cell`), and `cm-md-listmark` mixed with `cm-md-li-bullet`; in `editorial-tri-tone` a `.cm-md-page-*/` inside a banner comment closed the comment early and swallowed the 28px base
- `themes/broadside.css` and `themes/pink-script-dark.css` are the reference implementations and stay untouched

### 🐛 Fixed — slide PDF export dropped or added sheets

- **Single pass first, six-page chunks only as a fallback** (`src/renderer.ts`) — the deck is exported in one pass; if the print layout still reports fewer DOM pages than the deck has, export falls back to chunking (`SLIDES_FALLBACK_CHUNK_PAGES = 6`; eight pages already overflow into seven sheets)
- **Chunk slicing corrected** (`src/slides-markdown.ts`) — a `---` belongs to the page it ends, so the cut used to carry the separator into the next chunk and add an empty sheet. Chunks now drop trailing blank lines and separators, and page 0's `<!-- deck -->` block is re-emitted for later chunks (a comment is not a page, so the count is unchanged while chrome and foot survive)
- Result: all 33 template themes export 12 sheets / 12 pages (`stencil-tablet`, `soft-editorial` and `editorial-forest` take the chunked path because CM6 trims the rendered tail, 38–43s; the rest 4–7s)

### 📦 Install

```bash
npm install @bytechain.cn/colamd-themes@0.8.5
```

## Version 0.8.4 (2026-11-28) — Document Renderer, Slide Export & Present Window 📄

> Platform dependency bumped to @bytechain.cn/colamd@2.8.2; the theme contract is unchanged, so existing themes and exports keep working.

### 📄 Added — ColaMD document renderer

- **A renderer inside DSH's own document preview** — opening a `.md` file in the right sidebar now offers **ColaMD Theme** in the renderer dropdown. The plugin registers `@bytechain.cn/colamd-themes/document` on `documentPreviews` (`extensions: md / markdown / mdx`, `priority: "extension"`, `loading: "text-pages"`) and renders the body through `sidebar.right.tab.document`. No exported HTML, no extra browser window
- **Host render route** — `POST /api/bytechain/colamd-themes/render` takes `{ markdown, theme? }` (4 MiB cap) and answers `{ ok, theme, title, tone, css, html }`; an absent or unknown `theme` falls back to the current selection. Same-origin POST only (else 403 `untrusted-origin`), other methods 405
- **Theme picking in the document title bar** — the tab bar now carries a theme chip (palette icon + current theme name) to the right of the renderer dropdown (`DocumentThemeSwitch` on the keyed slot `sidebar.right.tab.document.action`, so it only appears while ColaMD theme is the active renderer). It opens the *same* panel as the composer chip — search box, `All / Light / Dark / Warm / Cool` categories, sample cards — hanging downwards and clamped to the viewport; picking a card writes the selection back, re-renders the open document and keeps the composer chip and preview tab in sync
- **Shadow-DOM isolation** — `renderThemeFragment` rewrites the theme stylesheet's `:root` to `:host` and flattens the standalone base CSS into the shadow root (`html` rule dropped, `body` → `:host`). Theme styling therefore cannot leak into the app chrome, and the app's own CSS cannot bleed into the document
- **Narrow-column readability** — fragment rendering left-aligns `p` / `li` / quoted paragraphs: the themes' justified text pulls visible gaps between glyphs at the 400–600px widths a sidebar gives it

### 🖼 Added — slide deck mode & export

- **Slide deck mode** — the document title bar now has a `Document / Slides` chip. In slide mode the Markdown is first split into pages (`<!-- slide -->` comments, `---` rules, or `#`/`##` headings) and then re-paginated by content weight (lists per item, tables per row with the header repeated, code per line), so a long section becomes several 16:9 pages instead of one overflowing one. Layout is container-query driven (`container-type: inline-size`, `cqw` units) and every size comes from the theme's `--slide-*` tokens — 37 of the 58 themes ship a slide token set. An accent hairline, brand top-left and `1 / N` top-right frame each page, and an inline fit script steps `--slide-fit` down from 1 to 0.42 when content would overflow
- **Export follows the mode** — the Export chip now offers what the current view can honour: slide mode gives **Slides PDF (16:9)** (one slide per page on the 1920×1080 design space → 1440×810 pt, the page's own CSS printed) plus **Slides PPT (.pptx)**, document mode gives **Document PDF (A4)** plus **Word (.docx)**. The PPTX is written by the zero-dependency OOXML builder as explicit text boxes (kicker, accent title, body, bullets, optional code frame), so it stays editable — but it is best-effort: PowerPoint fixes text boxes in place instead of scaling them with the page, so `--slide-*` tokens, columns and hairlines will not match the render 1:1. Reach for the slide PDF when you need "exactly what the page shows". `format=pptx` is accepted only with `mode=slides`; document mode still answers 400 `bad-format`. Files stream back from `POST /api/bytechain/colamd-themes/export` with the title taken from the document's first heading, encoded through `content-disposition`'s `filename*=UTF-8''`
- **Print fidelity** — `printPdf` switches to print media, waits for `document.fonts.ready`, re-runs the slide auto-fit (`window.__colamdFitSlides()`) and only then prints, so the scale measured on screen is not carried onto paper; the A4 path uses `@page { size: A4; margin: 0 }` with per-page cloned `15mm 14mm` padding (`box-decoration-break: clone`) so continuation pages keep their margins, paints `--page-bg` (falling back to `--seed-surface`) across the whole sheet so dark themes print a black page instead of white bands, and holds tables/code blocks together with `break-inside: avoid`
- **Slides are rendered by the upstream `slides.css` itself** — ColaMD-extend has no second slide HTML: it tags editor lines (`div.cm-line`) with `cm-md-page-N`, `cm-md-slide-<layout>`, `cm-md-page-title` … and lets `themes/slides.css` do the rest. That stylesheet now ships in the build (`src/templates/slides.css` → `dist/templates/slides.css`) and is used verbatim; we only remap the entry selectors (`body.presenting` → `.ct-stage.presenting`, `body.slides-printing` → `.ct-stage.printing`, `#editor` → `.cm-page`, one 1920×1080 paper box per slide). Typography ladder, chrome, footer and all eleven layouts (`cover`, `section`, `agenda`, `kpi`, `timeline`, `steps`, `matrix`, `two-col`, `figure`, `quote`, `closing`) are therefore identical to the editor instead of an approximation. `<!-- slide: <layout>` header blocks (with `kicker:` / `label:` / `chapter:` fields), single-line `<!-- slide-kicker: … -->` and deck-level `<!-- deck-brand: … -->` are parsed rather than leaked as literal comments, and the upstream `PAPER` token values (`--slide-body-size 25.92px`, `--slide-page-pad-x 115.2px`, …) are pinned so scaling and printing do not drift
- Theme-scoped slide rules now apply too (`body.presenting` / `#editor` are mapped the same way), so per-layout colours such as pink-script-dark's magenta cover title come from the theme; `slides.css` loads first and the theme overrides it, exactly like upstream
- `vw`/`vh` become `cqw`/`cqh` against the 1920×1080 paper, so 66 % zoom, the in-tab view and a 1440×810 pt PDF all measure the same as upstream
- Outside fullscreen, slides now scroll as a deck of cards; fullscreen keeps the one-page-at-a-time deck mode
- **Dense pages now split instead of shrinking forever** — `blockWeight` adds a fixed per-block overhead, the cover layout is reserved for a genuinely light first page (≤1 block, weight < 260) and centres with `margin-top: auto` so an overfull slide pushes down rather than clipping its title
- **Zero-dependency OOXML** — `src/dsh-zip.ts` writes STORE archives (CRC32, UTF-8 name flag, fixed timestamps so output is byte-reproducible) and `src/dsh-office.ts` builds `.docx` / `.pptx` directly: Word gets Normal/Heading1-4/Quote/Code/ListParagraph styles, two-level numbering and repeating table headers; PowerPoint gets 32pt bold accent titles, 18pt body, `a:buChar •` bullets and 12pt mono code on a dark fill, with `a:latin/a:ea/a:cs` set on every run so CJK does not fall back to a Latin face. Neither a pptx nor a docx library was added
- **Shared block AST** — `src/dsh-preview.ts` now parses Markdown into `MdBlock`s that both the HTML renderer and the Office exporters consume; the refactor was verified byte-identical against four real documents (demo, CHANGELOG, README, README_CN)
- PDFs are printed by the host's own puppeteer (`printBackground`, `preferCSSPageSize`, zero margins). Slide printing zeroes the document wrapper's margin/padding first — otherwise the first page is pushed down and a 14-slide deck prints as 16 pages

### 🖥 Added — full-screen present window

- **A real detached window, not a cramped sidebar** — the `Fullscreen` chip in the document title bar (and the matching button on the preview tab) opens a popup. The Electron shell's `secureWindow` only allows `window.open()` on `http://127.0.0.1|localhost` and denies empty URLs, so the host delivers the page instead: `POST /present` stores the rendered HTML under a UUID token (10-minute TTL, 24 slots, expired entries pruned on write) and returns `{ ok, url }`; `GET /present?token=…` serves it (404 explainer when the token is unknown or stale) and `GET /present?theme=…&mode=…` renders the sample deck for the preview tab
- **Present layer** (`renderPresentDocument` + `PRESENT_STYLE` / `PRESENT_SCRIPT` in `src/dsh-preview.ts`) — slide decks show one page at a time and page with `←`/`→` / `PageUp` / `PageDown` / space / `Enter`, jump with `Home`/`End`, toggle fullscreen with `F`, and flip on half-screen clicks; documents get a centred 920px column with normal scrolling. A bottom HUD reads `1 / N ←/→ page · F fullscreen`, fades after 2.2 s and returns on mouse move
- **Fixed a slide color bug found on the way** — `renderSlidesFragment` rewrites `:root` to `:host` for shadow DOM, but `renderSlidesDocument` (slide preview tab, slide PDF export, present window) is a standalone document where `:host` is an invalid selector: the whole theme token block was dropped and only `SLIDES_CSS`'s fallback colors survived — close enough to Elegant's vermilion that nobody noticed. Standalone documents now fold `:host` back to `:root`, so dark themes render with their own tokens (`--seed-accent` went from `#b0401f` to `#6e79dd` for `linear-dark`)

## Version 0.8.3 (2026-11-28) — DSH Theme Picker & Sidebar Preview 🎨

### 🎨 Added — theme picker inside DSH

- **Client bundle** ([`client/client.js`](client/client.js), hand-written, no build step, only depends on the platform module table's `react`) — registers a **theme chip** in the composer tool row (`conversation.input.left`, `order: 12`). Opening it shows a card grid of theme samples: every card's background, accent bar, "Aa" and code lines are painted from that theme's own seed tokens, so depth and color temperature read without a preview. The panel carries a search box and `All / Light / Dark / Warm / Cool` groups, closes on Esc / outside click / resize, and clamps itself inside the viewport using the chip's live rect. It renders in the **top layer** (`popover="manual"` + `showPopover()`) so an ancestor with `transform`/`overflow` cannot clip it
- **Sidebar preview tab** (`sidebarRightTabs` page kind `colamd-themes-preview`, body registered on `sidebar.right.pane.tab`) — an iframe carries the host-generated standalone document; the toolbar offers ‹ › theme stepping, a 520px narrow-column toggle and reload, and the iframe refreshes through a `v=` timestamp whenever the selection changes. If the sidebar is collapsed, the panel's "Preview in sidebar" button expands it before opening the tab
- **Theme catalog** ([`src/dsh-theme-catalog.ts`](src/dsh-theme-catalog.ts)) — parses the `themes/*.css` banner comments (`ColaMD 主题：…` / `ColaMD Theme: …` / `风格：…`) into title, subtitle and description, derives light/dark from the first `:root` block's seed surface (relative luminance) and warm/cool/neutral from the accent's HSL saturation and hue; 57 entries, `template.css` skipped, 15 s TTL cache with in-flight dedupe
- **Self-contained preview renderer** ([`src/dsh-preview.ts`](src/dsh-preview.ts)) — full Markdown → semantic HTML pass (headings, aligned tables, nested lists, task lists, fenced code, blockquote, inline code/link/strong/em/del/mark) emitted as a `<!doctype html>` document with the theme CSS wrapped around `<article class="colamd-document">`; **no `@bytechain.cn/colamd` dependency at runtime**, and the theme CSS stays fully isolated inside the iframe

### 🧩 Changed — DSH plugin contract

- `src/dsh-plugin.ts` `inject` grew from `["skills"]` to `["skills", "webServer"]`; `apply()` is now async and returns the route disposers. Three exact routes on the Harness `webServer` service: `/api/bytechain/colamd-themes/catalog` (catalog + current selection), `…/preview` (standalone document, theme whitelist, 20 s mtime cache, optional `width=320…1600`), `…/selection` (GET reads, POST writes, same-origin only, other methods 405). When the web server is unavailable the route registration only warns `[colamd-themes] UI routes unavailable: …` and the skill provider still registers
- `package.json`: new `exports` map (`"."` / `"./client"` / `"./package.json"` / `"./dist/*"` / `"./themes/*"` / `"./skills/*"`), `files` gained `client`, new `dsh.client` (`platform: "web"`, `immediately: true`, inject conversation / sidebar-right / locale), version bumped to `0.8.3`
- The current selection persists to `~/.colamd-themes/dsh-ui.json`, validated against the catalog on load, falling back to `elegant` for unknown ids

### 🐛 Fixed — client wiring

- `ctx.locale.bind(ns)` returns a translator **function**, not a dictionary object; reading it as a dictionary rendered every label as its key (`chip`, `groupDark`…). `pick()` now accepts both shapes
- The panel previously used `Canvas`/`CanvasText` system colors, which drift from the DSH theme; it now consumes `--dsw-alias-bg-overlay` / `-bg-layer-1` / `-bg-layer-2` / `-border-l1` / `-border-l2` / `-brand-primary` / `-label-primary` / `-label-secondary` / `-state-error-primary` with `color-mix` fallbacks, so the chrome follows the app's own light/dark theme. `.ct-pv` declares the same token set (the sidebar body is not a descendant of `.ct-root`) and gained `min-height: 260px` so the iframe cannot collapse
- `box-sizing: border-box` added — the panel width was content-box, so padding and border pushed it past the viewport clamp
- Picking a theme card now writes the selection, closes the panel **and opens the sidebar preview tab** (expanding the sidebar first when collapsed), so the choice is visible immediately; the panel footer button and the sidebar guide entry remain as manual entries

### 📦 Install

```bash
npm install @bytechain.cn/colamd-themes@0.8.3
```

## Version 0.8.1 (2026-11-24) — Long-Deck Export Fix 🧩

### 🧩 Fixed — slide PDF export drops pages on long decks (PDF-03)

- **Chunked deck export** — decks longer than 10 pages are split at page boundaries into ≤10-page chunks (new `exportDeckChunks` in `slides-markdown.ts`), each rendered on a fresh print layout and merged with `pdf-lib` (new runtime dependency, loaded lazily only on the multi-chunk path; saved with `useObjectStreams: false` so the raw `/MediaBox` scan keeps verifying the merged paper size). Root cause: CM6's height map underestimates paper-layout line heights for pages it never rendered, so the platform's per-page measure trims the DOM tail on long decks and the trimmed pages lose their sheet breaks — a 15-page deck exported as 13 sheets
- **Full-render guarantee for every pass** — the headless shell now reaches the `EditorView` through CM6's `cmTile` DOM registration (`window.__getView` in the served shell HTML) and pins its private `printing` flag (the same switch the platform's `renderWholeDocument` flips) during the slide export, plus a post-enter repair pass that verifies the rendered page count against the deck page count and re-enters the print layout when pages are missing
- No behavior change for decks ≤ 10 pages; the merged artifact passes PDF-01…05 (15 pages / 1440×810pt verified)

### 📦 Install

```bash
npm install @bytechain.cn/colamd-themes@0.8.1
```

## Version 0.8.0 (2026-11-24) — ColaMD-extend 2.8.0 Alignment 🎞️

### 🎬 Changed — slide PDF export realigned with the platform's 2.8.0 refactor

- **Dependency bumped to `@bytechain.cn/colamd@^2.8.0`** — the 2.8.0 contract keeps the exact 27-live / 18-dead variable set of 2.7.13 (only `contractVersion` changed), so every theme CSS carries over unchanged. `SUPPORTED_CONTRACT` / `SUPPORTED_CONTRACTS` / `MIN_RENDERER_VERSION` / `SLIDES_EXPORT_MIN_VERSION` converge on `2.8.0` in `src/compat.ts`; compat-line copy and upgrade hints in `cli.ts` / `export-cli.ts` follow
- **New slide paper: 1920×1080 design space** — the sheet is now 20×11.25in @96dpi → **1440×810pt** in the PDF (was 1280×720 → 960×540pt), body size pinned at 25.92px, the same scale as the presenting view. The headless viewport is pinned to 1920×1080 so viewport-derived tokens resolve identically on screen and on paper (`src/renderer.ts`)
- **CLI-side font fitting removed** — the old `fitSlidesToSheet` shrink pass (scale floor 0.6) is gone: since 2.8.0 the platform scales any overflowing page back onto one sheet by whole-page `zoom` measured on the paper, which is what keeps PDF-03 page parity. `PDF-02` wording updated to the new paper size (`src/pdf-check.ts`)
- **`SLIDE_TOKENS` synced with 2.8.0 slides.css** (`src/slides.ts`) — added `--slide-body-size` `--slide-chrome-pad-y` `--slide-chrome-logo-h` `--slide-foot-pad-y` `--slide-img-max-h` `--slide-figure-max-h`; removed the dead `--slide-page-top-pad-print` (no longer emitted by `buildFullSlideTokens`). Note: the 8 viewport-derived tokens are pinned to fixed px on `body.slides-printing` by the platform — theme overrides of those tokens only apply in the presenting view

### 🎨 Changed — themes cleanup for the new paper

- **Obsolete "export paper calibration" blocks removed** — `body.slides-printing` shrink/density rules computed for the old 1280×720@24px paper (the §1.7 blocks, e.g. `editorial-forest.css` / `pink-script-dark.css`) would double-shrink the sheet under 2.8.0, so they are deleted across the reference-template themes. Necessary mirrors are kept untouched: background bleed layers, per-line text colors, chrome/foot styling
- **Dead `--slide-page-top-pad-print` removed from all 37 themes** carrying it; stale §1.6/§1.7 cross-reference comments updated. All `themes/*.css` pass `validate` against the 2.8.0 contract (slide layout + PPT export supported)

### 📚 Changed — docs sync

- **SKILL.md + 7 host mirrors regenerated** (`node skills/build-skills.js`, frontmatter in `build-skills.sh` moved to the 2.8 anchor) — the slide-layout section documents the 2.8.0 export alignment (1920×1080 design space, whole-page zoom, obsolete-calibration warning), PDF-02/PDF-03 wording updated, 2.8.0 token inventory noted
- **README.md / README_CN.md** — slide PDF paper (1440×810pt), platform requirement `^2.8.0`, contract version wording; **`docs/slide-theme-replication.md`** gains pitfall #15 (never re-add export calibration blocks; viewport-derived tokens are pinned on paper)

### 📦 Install

```bash
npm install @bytechain.cn/colamd-themes@0.8.0
```

## Version 0.7.1 (2026-11-23) — Publish Integrity, Theme Waivers & MCP Fixes 🔒

### 🔒 Fixed — stale `dist` shipped inside the npm package

- **`prepack` hook** — `npm pack` / `npm publish` now runs `npm run build:all` first, so the tarball always contains a rebuild of the current source. The 0.7.0 tarball shipped a stale `dist`: `cli.js` was missing the `ppt` command (11 vs 12 commands), `slides-markdown.js` was 553 lines vs 864 in source, and it carried an orphaned `dist/mermaid-presets.js` whose source file had already been deleted — DSH installs reported "dist contents are old". `prepack` is used instead of `prepare` because the latter also fires on local `npm install`, where a fresh clone lacks `mcp-server` dependencies and would fail the install
- **`clean` runs before every build** — `dist/` is wiped on build so removed sources can't leave orphan artifacts behind (the `clean` script only touches the root `dist`, never `mcp-server/dist`)
- **`dist/build-info.json` build stamp** (new `scripts/stamp-dist.js`) — writes `name` / `version` / `builtAt` at build time; compare it with `package.json` to tell whether an installed `dist` is stale. Mtime can't be trusted: npm normalizes tarball mtimes to 1985-10-26 and pnpm reuses content-addressed store files, so an installed tree shows a layer of historical install dates

### ✨ Added — plan-first condensed deck workflow (SKILL.md)

- **New "总到分精炼生成（长文档 → 精炼幻灯片）" section (summary-to-detail condensed generation for long documents)** — long documents no longer take the structural fast path (which copies the source block by block). Three phases: (1) Summary — read the whole document, produce a global summary + narrative arc (Hook/Context/Core/Shift/Takeaway) + section & page budget; (2) Detail — write `<name>.plan.md` (page number / layout / chapter kicker / page purpose / condensed content / layout rationale, plus a capacity check & cut list) for user review; (3) on confirmation, hand-write `<name>.slides.md` once (deck block + per-page `<!-- slide: -->` directives)
- **Condensation & layout-selection rules** — drop background/transition/minor examples, keep conclusions/data/evidence/quotes/actions; pick from the 11 layouts by content shape (numbers→kpi, dates→timeline, ordered→agenda/steps…); dedupe kicker/chapter; avoid 3 identical layouts in a row; split over-capacity pages before shrinking type
- **Invocation rules 1a & 7** — fixed sequence for condensed decks (`validate` once → at most one repair round → `export-slides` once); agent hand-written decks bypass `to-slides`/`ppt` to avoid re-injected directives. Synced into all 7 agent mirrors and `.trae/rules`; CLI unchanged

### 🛡 Added — machine-readable theme waivers & CI

- **`colamd-allow` waivers** — a theme can now declare its intentional paradigm deviations in one line, `/* colamd-allow: SL-01, CR-04 */`. `validate` stops failing on those identity items but still reports them in `--json.waived` and `--verbose`. Only the design-identity families (`SL-` / `CR-` / `NT-`) are waivable; contract/mechanical rules (`CSS-*`, `SLIDE-*`, `SLIDES-*`) are rejected (verified with a negative case: a dead variable stays a hard failure even when listed)
- **31 reference-template themes declared** — waivers derived from each file's existing documented deviations; `themes/*.css` is now **58/58** green under `validate`
- **GitHub Actions CI** — `.github/workflows/ci.yml`: `npm ci` (Chrome download skipped) → build CLI + MCP → per-file theme validation → sample deck validation
- **Tags restored** — `v0.7.0` and `v0.7.1` created (the repo had stopped tagging at `v0.6.2`)

### 🎨 Fixed — `pink-script` readability

- **Link color `#ff66a8` → `#b3155a`** — the neon pink was used as body text color at 2.4:1 on the pink paper, making links and bold runs nearly unreadable; the darker shade reaches 5.8:1 on paper and 5.0:1 on panels, while neon pink stays on color blocks and diagram accents

### 📡 Changed — DSH host compatibility

- **Optional peer range narrowed to the 0.2.x line** — `@deepseek-ai/dsh-skill` now accepts every 0.2.x rc patch line (0.2.0–0.2.9) and nothing else (`^0.2.0-rc || … || ^0.2.9-rc`), so future 0.2.x rc releases need no further changes; 0.1.x and 0.3+ host lines are intentionally out of scope. Semver's prerelease rule forces one comparator per rc patch line; the runtime still consumes only the stable `BUNDLED_SKILL_RANK` constant

### 🔒 Fixed — MCP publish availability

- **MCP dependencies hoisted to root** — the published tarball only carries `mcp-server/dist/index.js` (bin auto-include), which imports `@modelcontextprotocol/sdk` and `zod`. Both were declared only in `mcp-server/package.json` (never packed), so an installed `colamd-themes-mcp` died with `Cannot find module`. Both are now root `dependencies`
- **Dead `list_mermaid_presets` tool and `mermaidPreset` argument removed** — the `mermaid-presets` command and `-m` option were deleted in the 2.7.7 Pele migration, but the MCP server still forwarded them, so every call failed. Zod schema, tool list, dispatch branch and the README tool table were updated (the table now also lists the 0.7.0 `ppt` / `to_slides` / `export_slides` / `check_pdf` tools)

### 🧹 Changed — repository hygiene

- **`.tmp-export/` untracked** — debug scripts removed from the git index and added to `.gitignore`
- **Selective `.trae/` ignore rules** — `rules/` and `skills/` are `build:skills` outputs that were ignored yet force-tracked, so every regeneration dirtied the tree; they are no longer ignored, while `documents/` stays local
- **`mcp-server` marked `private: true`, version aligned to 0.7.1** — the MCP server ships inside the root package (which already exposes the `colamd-themes-mcp` bin), so it needs no separate publish; the old 0.3.0 version had drifted from the main package

### 📦 Install

```bash
npm install @bytechain.cn/colamd-themes@0.7.1
```

## Version 0.7.0 (2026-11-22) — One-Shot PPT: Markdown → 16:9 Slide PDF 🎬

### 🎬 Added — One-shot deck generation & slide PDF export

- **`ppt <input.md>`** — one command does the whole job: source markdown → slide-deck markdown (`<input>.slides.md`) → directive/content contract → 16:9 PDF (`<input>.slides.pdf`) → PDF-01…05 content check. Any failing step short-circuits with an actionable reason. `--md-only` stops after the deck; `-t / -d / --deck-brand / --deck-title / --deck-meta / --deck-logo / --no-adapt` mirror the step-wise commands
- **`export-slides <deck.md>`** — export an existing deck using the platform's slide-sheet layout (requires `<!-- deck` or `<!-- slide:` directives; a non-deck input fails with a pointer to `to-slides` / `ppt`)
- **`exportSlidesPDF()`** — no longer goes through the semantic export DOM: it lays the live editor out on 1280×720 sheets via `enterSlidesPrintLayout` / `exitSlidesPrintLayout` (`preferCSSPageSize`, zero margins, print backgrounds) and keeps `--slide-*` tokens. The headless viewport is pinned to 1280×720 — with the default 800×600 viewport the cover title wrapped to three lines and every card page overflowed
- **Automatic sheet fitting** — before printing, each page's real height is measured; if any page exceeds one sheet the sheet type size is stepped down (up to 3 measure→scale passes, floor 0.6), so `PDF-03` (PDF pages = deck pages) holds and a page never spills onto a second sheet
- **Layout content contract & adaptation (`slides-markdown.ts`)** — `LAYOUT_CONTRACT` encodes item counts, list shape, row-title/number/date/figure/quote/two-column requirements for all 11 layouts. `markdownToSlides(..., { adapt })` (on by default; `--no-adapt` disables) adds `**row titles**`, downgrades kpi without numbers / timeline without dates to matrix, splits over-capacity lists into continuation pages (`label: <title> (cont.)`), splits oversized paragraphs at sentence boundaries, and gives a trailing quote its own page. `splitIntoPages` no longer lets the cover swallow the next h2 section
- **New rules SLIDES-07 / SLIDES-08** — layout/content mismatch (SHOULD) and estimated single-page overflow (SHOULD); `validate <deck.md>` reports both
- **Unified CLI invocation contract** — new `src/utils/output.ts`: one-line summaries by default, one-line `--json`, detail only with `--verbose`, failures print only failing items, and spinners are disabled for non-TTY/JSON. Wired into `to-slides` / `validate` / `export-*` / `check-pdf` / `ppt`
- **Platform capability probe** — `compat.ts` gains `slidesExportSupported` (inspects the lib bundle for `enterSlidesPrintLayout` / `exitSlidesPrintLayout`) and `SLIDES_EXPORT_MIN_VERSION`; the compat line now reports "PPT export: supported/not supported" and old platforms get an upgrade command instead of a crash
- **MCP tools** — new `ppt`, `to_slides`, `export_slides`, `check_pdf`; all pass `--json` by default and are described as one-shot
- **SKILL.md unified invocation logic** — new Quick tasks table and Invocation rules (one command per task, no redundant `validate`, do not read artifacts back, stop on failure), regenerated into all 7 agent targets and `.trae/rules`

### 📦 Install

```bash
npm install @bytechain.cn/colamd-themes@0.7.0
```

Requires `@bytechain.cn/colamd@^2.7.13` whose lib entry exposes the slide export API.

## Version 0.6.2 (2026-11-17) — Export PDF Content Contract & Slide PDF Fidelity 📄

### 📄 Added — Export PDF content checks (PDF-01…05)

- **Artifact-side contract (`src/pdf-check.ts`)** — the CSS contract guards what goes INTO the renderer; the PDF contract guards what comes OUT. `export-pdf` now auto-runs a content check after every export and prints a report; a new `check-pdf <file.pdf> [-d <deck.md>]` command inspects any existing PDF standalone. Rules: **PDF-01** (MUST) the PDF parses with ≥1 page; **PDF-02** (MUST) page size consistent, and slide exports must be 16:9 paper (1280×720 @96dpi = 960×540pt); **PDF-03** (MUST) slide page count = deck page count (the most common fidelity failure is one overflowing page spilling onto two sheets); **PDF-04** (SHOULD) no blank pages (< 5 chars of page text); **PDF-05** (SHOULD) the deck title (chrome) appears in the PDF text (whitespace-stripped matching, immune to Chromium glyph-run splitting). MUST violations exit 1
- **pdf-parse must run in a clean `node -e` subprocess** — pdf.js v1.10's worker deterministically mis-reports `bad XRef entry` under tsx/esbuild module transforms on perfectly valid PDFs (including real Chromium exports) that plain `node` parses fine. The buffer goes over stdin, results come back as one JSON line on stdout, and the pdf-parse module path is resolved by the CLI via `createRequire` and passed through the environment
- **Deck introspection helpers** — `slides-markdown.ts` exports `countDeckPages()` and `extractDeckChrome()` (deck block logo/brand/title/meta, first-h1 fallback)
- **Contract docs synced** — SKILL.md gains the "Export PDF content checks (PDF-01…05)" section; `build:skills` regenerated all 7 agent targets and `.trae/rules`

### 🎨 Fixed — editorial-forest green-slide readability & export fidelity

- **Export-side invisible text (root cause)** — many `body.slides-printing` color rules lacked the `#editor .cm-content` id weight and were overridden by document rules (`.cm-md-strong{ink}` etc.), leaving ink text on the deep-green pages in PPT-PDF (1.77:1). All export inline selectors now carry the id weight (matching the pink-script-dark implementation conventions)
- **Presenting-side small text** — small pink-on-green text (#e89cb1, 4.61:1) switched to `--forest-pink-bright` #f6c9d6 (≥5.28:1): cover subtitle/lead, kicker, chrome/foot, KPI tag, timeline entry titles, closing list marks, agenda card 1. Large brand elements (220px cover title, KPI numbers) keep the accent (large-text 3:1 met)
- **Row-level color override (key fix)** — upstream sets colors directly on the layout line elements (kpi/timeline = `--text-secondary`, closing = `--text-muted`, page-lead = `--text-secondary`), and **a color set on the element always beats a color inherited from `.cm-content`** — so with colors only on the ancestor, the descriptions under KPI numbers / timeline years stayed dark grey on green (≈2.7:1). The theme now writes the color back onto the rows themselves (`.cm-md-slide-kpi.cm-md-li` etc., `#editor .cm-content` id weight): kpi/timeline descriptions = cream 88% (6.6:1), closing rows = brightened pink (5.28:1), figure and pink-page leads take their page's color. Verified with a Puppeteer computed-color probe: all 8 green-page text roles now ≥ 4.5:1
- **Per-page background fidelity on export** — upstream slides-export paints the whole sheet with a single body background (`!important`), so the old `body.slides-printing:has(...)` page recoloring lost the cascade and green/pink pages dropped their background. Backgrounds now paint at line level (every line carries `cm-md-slide-<layout>`), with ±77px negative margins restoring full bleed; vertical spacing on green pages converts margin → padding (margin areas don't receive the line background); leftover `~ *` sibling selectors replaced by direct line-class hits
- **New 1.7 export paper calibration** — 1280×720 @24px/em conversion: cover/section/closing/quote/title token overrides, list font-size calibration (26px-base → 0.667em, 30px-base → 0.833em, 32px-base → 0.89em), hardcoded kpi/figure/quote sizes converted, density block (line-height 1.62 / compressed empty lines / table & code), chrome/foot fixed-px scaling; the old ×0.88 double-shrink block removed

### 📦 Install

```bash
npm install @bytechain.cn/colamd-themes@0.6.2
```

## Version 0.6.1 (2026-11-16) — Local HTML Template Extraction & Full Slide Tokens 🎨

### 🎨 Added

- **`from-html <file>` extractor** — extract a theme from a local HTML file. The URL extractor's parsing core is refactored into a reusable protected `extractFromHtml()`, and a sibling `template.json` (when present) supplies authoritative metadata: slug/tagline as theme name/description, `typography.display/body/mono` + `serif_cn/sans_cn` as font stacks with CJK fallback and a trailing generic family (SLIDE-03). The `extract` auto-detect chain now recognizes local `.html/.htm` files too
- **Color extraction: semantic tokens + luminance/saturation heuristics** — colors come from the template's `:root` custom properties: exact semantic-name matches first (`--bg`/`--text`/`--accent`…), then substring variants (`--c-bg`/`--fg`/`--ink`…), then luminance-sorted background/foreground with the most saturated well-separated chroma as accent. `normalizeColor` now treats `var()` references as unknown (empty → paradigm defaults), so they can never reach downstream `hexToRgb`
- **Palette sanitizer** — after template colors override the paradigm defaults, invalid or wrongly-ordered derived colors are re-derived by linear interpolation: SL-04 luminance ordering (dark: surface < panel < panelAlt), CR-02 muted-text contrast ≥ 4.5:1 (preserving the foreground hue axis, NT-01), NT-02 border visibility
- **Full slide token derivation (`buildFullSlideTokens`)** — the `--slide-*` section grows from 0.6.0's brand voice (title font / mono / weight + preset overrides) to 24 per-layout tokens: cover/section/closing title ladder from the template's own display/body ratio, page title / KPI / quote / kicker / chrome / page padding derived from mood tags (bold/quiet/tech), density, formality and scheme. Design hints travel via `ThemeStyle.slideDesign` (`SlideDesignHints`); themes without hints degrade to the exact 0.6.0 output (fully backward compatible)
- **Auto slide-preset detection** — a valueless `--ppt` flag trusts the preset the extractor picked from the template's display font (serif names → serif, mono → mono, otherwise sans); an explicit `--ppt <style>` still overrides
- **34 themes from beautiful-html-templates** — batch-extracted from 34 slide-deck templates: 17 sans (Space Grotesk / Bebas Neue / Barlow families) + 17 serif (Cormorant / Bodoni Moda / Playfair families), all within the 300-line contract limit. Catalog with per-theme style notes: `themes/README.md`

### 🔧 Changed

- `UrlExtractor.parseCssRules` / `extractAllStyles` relaxed from private to protected (subclass reuse); `normalizeColor` recognizes `var(` prefixes (benefits network sources equally)
- The generator pipeline now calls `buildFullSlideTokens`; output is identical when `slideDesign` is absent

### Verified

- `tsc --noEmit` clean; batch extraction of all 34 templates with zero failures
- Full `validate` run: `:root` contract pass, platform compat `@bytechain.cn/colamd 2.7.13`, slide layouts supported
- Sample exports (vellum dark / coral mixed / 8-bit-orbit neon dark) render faithfully (vellum: `#2a3870` navy + `#e8d85c` warm yellow + `#3a7878` dusty teal)
- Highly saturated templates keep their intentional SL-01/SL-02 paradigm warnings by design (not contract errors)

### Upgrade

```bash
npm install @bytechain.cn/colamd-themes@0.6.1
```

---

## Version 0.6.0 (2026-11-16) — PPT Slide Layout Support (ColaMD 2.7.13) 🎞️

### 🎞️ Added

- **PPT style in themes (`--ppt`, off by default)** — `from-url` / `from-docx` / `from-pdf` / `extract` accept `--ppt [serif|sans|mono]` to emit a `--slide-*` token section (SECTION 1.5) into the generated theme. Presets mirror upstream voices: `serif` = magazine default, `sans` = Notion-like (sans titles, centered cover), `mono` = Writer-like (mono titles). Only the brand layer is derived (`--slide-title-font` / `--slide-mono` / `--slide-title-weight`, with CJK fallback + generic family ensured); the layout size ladder stays at upstream defaults. Custom theme CSS loads after upstream `slides.css`, so `:root` tokens win at equal specificity
- **Markdown → slide-deck Markdown (`to-slides`)** — `colamd-themes to-slides <input.md> -o <output.md>` (plus `--deck-brand/--deck-title/--deck-meta/--deck-logo`) splits a plain document into pages (upstream pagination semantics via `@lezer/markdown`) and infers all eleven built-in layouts from content structure, emitting deck chrome and per-page header blocks with chapter tracking. The output is self-checked against the directive contract before writing
- **Slide rule validation** — `validate` now accepts `.md` files and enforces the directive contract: page-first placement (SLIDES-01), layout-name syntax (SLIDES-02), unknown-layout warning (SLIDES-03), page/deck field-key whitelists (SLIDES-04/05), and the `slide-css` safety subset rejecting `position: absolute/fixed` / `z-index` / pseudo-protocol URLs (SLIDES-06). Theme-side slide rules: unknown `--slide-*` tokens (SLIDE-01), structure selectors must live under `body.presenting` / `body.slides-printing` (SLIDE-02), CJK+generic title font stacks (SLIDE-03)

### 🔧 Changed

- **Single-contract compat layer on 2.7.13** — exact contract match accepts only `2.7.13` (the stable slide layout release; its contract.json is identical to the previous anchor — no live/dead variable changes, themes carry over unchanged). `SUPPORTED_CONTRACT` / `MIN_RENDERER_VERSION` both point at `2.7.13`. New `slidesSupported` probe: version ≥ `2.7.13-rc.1` or rc.2-specific CSS markers; the platform compat line reports "slide layouts: supported/not supported"
- **Theme audits fixed** — `indigo-deck` paper layers desaturated to the paradigm limits (SL-01/SL-02: surface/panel/panelAlt now on a single 210–213° axis within ≤5% / ≤10% saturation; the indigo identity moves to accent/highlight/Pele), and `swiss-lemon-dark` drops the vertical padding on code block edge lines (CSS-03). All 23 shipped themes now pass `validate` with zero issues
- New dependency `@lezer/markdown@^1` (same parser family as upstream). Skill + workspace rule files document the slide directive syntax, the 11 layouts, token presets, and all validation rules; regenerated for all 7 agent targets

### 📌 Scope notes

- Exports through `buildExportHTML` remain document-style (the upstream lib build keeps slide CSS out of `colamd.css` — in 2.7.13 it ships only in the renderer assets used by the app's presentation mode) — presentation layouts apply in the ColaMD app, and the compat probe points the way. `slide-js` generation is out of scope (documented syntax only)

### Upgrade

```bash
npm install @bytechain.cn/colamd-themes@0.6.0
```

---

## Version 0.5.9 (2026-11-14) — Ecosystem Guide & Downloads

### Documentation

- **ColaMD-extend introduction and desktop downloads** — both English and Chinese READMEs now introduce the upstream cross-platform desktop editor and rendering engine, with links to the project guide, official website, and latest desktop release
- **vscode-colaview introduction and extension installation** — the new ecosystem section covers ColaView MD's live Markdown preview, KaTeX/Mermaid rendering, HTML/PDF/Word export, setup steps, and Visual Studio Marketplace installation
- **Theme usage guidance** — generated CSS themes now have direct import instructions for both the ColaMD desktop app (**Theme → Import Theme**) and ColaView MD (**Import Custom Theme...** or the workspace `.themes/` directory)

This is a documentation-only release. The theme contract, shipped CSS themes, and export behavior are unchanged.

### Upgrade

```bash
npm install @bytechain.cn/colamd-themes@0.5.9
```

---

## Version 0.5.8 (2026-11-14) — Export Token Optimization & ColaMD 2.7.12 🚀

### 🛰 Platform — ColaMD 2.7.12

- **Contract anchor 2.7.11 → 2.7.12** — `SUPPORTED_CONTRACT` in [`src/compat.ts`](src/compat.ts), the CLI/validator labels, the generator/model/validator comments, and the DSH skill description now read **2.7.12**. Upstream has **no breaking contract change** — `themes/contract.json` only bumps its `contractVersion` string; the 27 live variables, 18 dead variables, `.cm-md-*` hooks, and the renderer API surface are unchanged. The dependency is bumped `@bytechain.cn/colamd@^2.7.11` → `^2.7.12` (now published on npm); `validate` reports "contract 2.7.12, consistent with the theme contract". Upstream 2.7.12 changes (none touch the theme contract): Android file-open & single-document UX, todo-checkbox backspace behavior, theme border-color polish, formula/chart preview cross-line incremental update fix

### 🚀 Added

- **Export-artifact token optimization (default on)** — the bundled `colamd.css` inlines 20 KaTeX `@font-face` blocks (~96% of the CSS, ~1.5 MB / ~400k tokens) so math renders offline. When an AI/LLM agent reads an export back, that dead weight is pure token waste. `export-html` / `export-pdf` / `export` now post-process the artifact by default: when the source markdown contains **no** math (`$$`, `$...$`, `\(..\)`, `\begin{..}`), all `@font-face` blocks are stripped, shrinking a typical export to ~57 KB (~15k tokens) while keeping content and every other style rule intact (the browser falls back to system fonts). Math documents keep their fonts automatically; `--keep-fonts` forces full embedding on any export command
- **Precise math detection** — `markdownHasMath` only reacts to unambiguous math markers; money mentions like `$1.5M` / `$90 亿` stay single-`$` and don't trigger font retention
- **Batch multi-format rendering reuse** — `export ... --format html,pdf` accepts a comma-separated format list; the same markdown renders both HTML and PDF inside **one** renderer/browser lifecycle (previously two CLI startups, each cold-starting Chromium)

### 🔧 Changed

- `renderer.ts` `RenderInput` gains `optimize?: boolean` (default `true`); new `optimizeExportHtml` / `stripMathFonts` / `markdownHasMath` helpers
- Export CLI options table (README / README_CN / bundled skill) documents `--keep-fonts` and the multi-format batch syntax; skill regeneration switched to the cross-platform `skills/build-skills.js` launcher (`npm run build:skills`)

### ✅ Verified

- Plain no-math paper: HTML 1,520,498 B → 79,377 B (−94.8%), title/abstract/keywords/sections/bibliography all preserved, `@font-face` and base64 payloads at zero
- Math document (`$$...$$`): all 20 fonts kept by default (1.5 MB); `--keep-fonts` behaves identically
- Money document (`$1.5M`): fonts correctly stripped
- `batch --format html,pdf`: one init produces both HTML (88 KB) and PDF (1.1 MB / 6 pages A4)

### 📦 Upgrade

```bash
git pull && npm install && npm run build
```

---

## Version 0.5.7 (2026-11-12) — DSH Activation Fix 🔧

### 🔧 Fixed

- **DSH plugin failed to activate (`mammoth` static import)** — `dist/extractors/docx-extractor.js` statically imported `mammoth`, which ships only in `devDependencies` and is never installed into a DSH profile. The Harness imports the package root (`dist/index.js` → `docx-extractor.js`), so activation died with `ERR_MODULE_NOT_FOUND: Cannot find package 'mammoth'`. `docx-extractor.ts` now resolves mammoth lazily through `createRequire` with two anchors (package tree → `process.cwd()`): only `from-docx` needs it at call time, activation never touches it
- **0.5.6 artifact was stale** — the lazy-loading fix landed after the 0.5.6 build and was never rebuilt, version-bumped, or published, so npm still served the static-import dist. dist is rebuilt and published as 0.5.7

### ✅ Verified

- `import('./dist/index.js')` loads cleanly (`name` / `inject` / `apply` intact); a full dist scan finds no static mammoth import

### 📦 Upgrade

```bash
git pull && npm install && npm run build
```

In DSH, upgrade the `@bytechain.cn/colamd-themes` component to 0.5.7 (the profile install must be refreshed — the already-installed 0.5.6 keeps the broken dist).

---

## Version 0.5.6 (2026-11-11) — Cross-Platform build:skills 🔧

### 🔧 Fixed

- **`npm run build:skills` failed on Windows hosts without `bash` on PATH** — the npm script invoked `bash skills/build-skills.sh` directly, and npm scripts run via cmd.exe on Windows, so hosts relying on Git-bundled bash (not on PATH) failed with `'bash' is not recognized`. A cross-platform launcher, `skills/build-skills.js`, now locates bash in order: derive from `git` on PATH (`<Git root>\bin\bash.exe`), the Git for Windows registry key (`HKLM/HKCU\SOFTWARE\GitForWindows\InstallPath`), well-known install roots (Program Files / Program Files (x86) / LocalAppData), and finally plain `bash`. Arguments pass through (`npm run build:skills -- dsh`), stdio and exit codes are inherited, and non-Windows behavior is unchanged (plain `bash`). `package.json` now runs `node skills/build-skills.js`; the launcher ships inside the `files` whitelist (`skills/`)

### ✅ Verified

- Full run (all 7 agent targets) and single-target passthrough (`-- dsh`) both succeed on a Windows host with no `bash` on PATH; `npm pack --dry-run` bundle complete (91 files / 133 kB — `cordis.patch.yml`, `dist/dsh-plugin.js`, `skills/colamd-themes/SKILL.md`)

### 📦 Upgrade

```bash
git pull && npm install && npm run build
```

---

## Version 0.5.5 (2026-11-07) — ColaMD 2.7.11 & Export Fixes 🚀

### 🚀 Platform — ColaMD 2.7.11

- `@bytechain.cn/colamd` upgraded `^2.7.8` → `^2.7.11`; the contract anchor (`SUPPORTED_CONTRACT`), CLI/validator labels, and `.trae/rules` workspace rules now read **2.7.11**. Upstream has **no breaking contract change** — 27 live variables, `.cm-md-*` hooks, and the renderer API surface are unchanged (a new `cm-md-li` hook was added). `validate` reports `2.7.11 (contract 2.7.11, consistent with the theme contract)`
- **Blockquote line background removed** — since 2.7.11 the editor paints the quote backdrop with `::before` + `--blockquote-bg` beneath the selection; a `background` on the `.cm-md-blockquote` line itself covers the code-block background of fenced code inside quotes. All 16 themes and both templates (`template.css` / `theme-template.hbs`) dropped the declaration; the export-side `.colamd-document blockquote` background is kept

### 🛠 Fixed — Export Pipeline

- **Blank printed HTML/PDF** — the platform's print stylesheet hides `body > :not(#editor-region)` (it targets the live app shell), while the standalone export places the document in `<article class="colamd-document">` directly under `<body>`: the PDF printed blank (954 bytes). `renderer.ts` now stamps the exported article with `id="colamd-export-document"` and injects a `@media print` override into the export HTML — HTML and PDF share the same artifact
- **Mermaid diagram background wrong in export** — Pele's SVG declares `--_bg: var(--pele-bg)` but never paints its own background: in the editor the diagram floats on the code-block line (`.cm-md-codeblock` backdrop), but 2.7.11's clean-html wraps it in a class-less `<div>` (the `cm-md-mermaid` class is dropped), leaving the diagram transparent over the page color. All 16 themes and both templates gained `.colamd-document svg.pele { background: var(--pele-bg); border-radius: var(--pele-radius); }` — the exact backdrop the editor uses

### ✅ Verified

- 16/16 themes pass `validate` with zero errors; elegant export HTML 1.54 MB (2 Mermaid SVGs, 49 `--pele-*` references intact); PDFs — elegant 6 pages / 903 KB, word-contract 6 pages / 795 KB (previously 954 blank bytes)

### 📦 Upgrade

```bash
git pull && npm install && npm run build
```

---

## Version 0.5.4 (2026-11-05) — Trae Skill Target 🎯

### 🎯 Added

- **Trae skill build target** — `skills/build-skills.sh` gains a `trae-skill` target (included in `all`) that generates `.trae/skills/colamd-themes/SKILL.md` from the same canonical source. The frontmatter follows Trae's project-skill constraints: `name` matches the directory name, and `description` is a single-line unquoted plain scalar with no `: ` or angle brackets (the router-visible trigger text). The existing `trae` target (`.trae/rules/colamd-themes.md` workspace rules) is unchanged — the two complement each other

---

## Version 0.5.3 (2026-11-02) — Platform Backward-Compatibility Hardening 🔧

### 🔧 Fixed

- **DSH 0.2.1-rc.5 compatibility** — the optional peer range for `@deepseek-ai/dsh-skill` is widened from `^0.1.5-rc.1` to `^0.1.5-rc.1 || ^0.2.0-rc || ^0.2.1-rc || ^0.3.0-rc || ^0.4.0-rc`. The 0.5.2 range could not match the dsh-skill shipped with the DSH 0.2.1-rc.5 runtime, so dsh-market's compatibility check rejected the plugin (advising uninstall/reinstall). Note: semver's prerelease rule forces per-patch enumeration, so new rc patch lines (e.g. 0.3.1-rc.x) need an appended comparator at release time
- **Windows path resolution bug** — `renderer.ts` (`findRendererPath`) and `cli.ts` (`findColamdCssPath`) built node_modules lookups from `new URL(import.meta.url).pathname`, which yields `/d:/...` on Windows so the module-relative candidate never matched. Both now use `fileURLToPath`
- **build-skills.sh CRLF truncation (0.5.2 regression)** — after the canonical `SKILL.md` gained CRLF line endings, `sed /^$/` could not match `\r` lines, so the extracted body was empty and all six generated agent skill files were silently truncated to bare frontmatter (~330 bytes) and shipped in 0.5.2. The script now strips CR before extraction and hard-fails on an empty body; all six files were regenerated, and the stale rendering-pipeline description in `SKILL.md` (PDF export must NOT use `emulateMediaType('screen')`) was corrected

### 🛡️ Added — Platform Compatibility Layer (`src/compat.ts`)

Upgrades to the ColaMD platform or the DSH runtime no longer surface as cryptic mid-render crashes or broken profile loads:

- **Contract drift detection** — reads the installed `@bytechain.cn/colamd` version and its machine-readable `themes/contract.json`, compares against the theme anchor contract (2.7.8-rc.2, 27 live variables), and reports missing live variables. Fully null-safe, never throws
- **Renderer API capability probe** — after editor init, the 4 methods the export pipeline calls (`applyTheme` / `setMarkdown` / `ensureAllPluginsRendered` / `buildExportHTML`) are verified; a future API drift fails fast with an error naming the installed version and the fix command
- **Non-fatal drift warnings** — export continues with a warning when the platform `contractVersion` differs; `cthemes validate` now prints a "platform compat" report line so drift is caught at validation time
- **DSH host-entry fault tolerance** — `apply()` catches registration failures and degrades to a warning instead of crashing profile composition when the DSH skills service shape changes; the CLI bins are unaffected

### 📦 Compatibility policy

- `@bytechain.cn/colamd` stays `^2.7.8-rc.2`: caret auto-follows stable 2.x lines; pure prerelease lines (e.g. 2.8.0-rc.x) are opt-in. Drift after an upgrade is diagnosed by the compat layer at `validate`/export time
- `@deepseek-ai/dsh-skill` is an optional peer whose runtime surface is one stable constant (`BUNDLED_SKILL_RANK`) — worst case of a range mismatch is a market notice, never broken functionality

### 📦 Upgrade

Uninstall 0.5.2 from dsh-market, then reinstall `@bytechain.cn/colamd-themes@0.5.3` (or `dsh plugin --profile <name> add @bytechain.cn/colamd-themes`). Standalone `npm install` is unaffected.

---

## Version 0.5.2 (2026-11-01) — DSH Plugin & rc.2 🧩

### 🧩 dsh-market Plugin Support

The package is now a first-class **DSH (DeepSeek Harness) plugin bundle**:

- `package.json` declares `dsh.bundle.patch` → `cordis.patch.yml`, inserting the `colamd-themes` Cordis entry into the profile composition
- New host entry `src/dsh-plugin.ts` (`name` / `inject: ["skills"]` / `apply`) registers the bundled `skills/colamd-themes/SKILL.md` with the Harness `skills` service via `ctx.skills.registerProvider` — the same provider protocol as the built-in dsh-ppt plugin
- `colamd-themes` / `cthemes` CLI bins ship with the bundle and become available to profile agents after install
- `@deepseek-ai/dsh-skill` declared as an **optional peer** (`^0.1.5-rc.1`): dsh-market validates it against the DSH runtime version, standalone `npm install` is unaffected
- `files` whitelist (`dist` / `themes` / `skills` / `cordis.patch.yml`) keeps the published bundle lean; `dsh-plugin` keyword added

Verified: build passes, host-entry protocol simulated (`apply` → `list`/`get` return the bundled skill with valid locator), `npm pack --dry-run` bundle contents complete.

### 📦 Dependency

- `@bytechain.cn/colamd` upgraded to `^2.7.8-rc.2` (published on npm). rc.2 is the upstream Word-export & image-layout release; the theme contract is unchanged (27 live / 18 dead variables, `contractVersion` bump only). A real-export smoke test on rc.2 passed (`:root` carries exactly the 27 contract live variables, mermaid Pele SVG + KaTeX intact).
- All contract version labels across code, docs, and the six generated agent skills unified to **2.7.8-rc.2**.

### 📦 Upgrade

```bash
git pull && npm install && npm run build
```

---

## Version 0.5.1 (2026-10-25) — 2.x Renderer Switch

### ⚡ Export Pipeline on the 2.x Library Renderer

Upstream ColaMD-extend 2.7.8-rc.1 restored the `dist/lib/colamd-renderer.js` library entry (the P0 gap from the 2.7.7 audit). `renderer.ts` now runs fully on 2.x:

- Theme CSS is consumed directly as `:root` declarations — the 1.5.x `bridgeLegacyBodyVars()` body bridge, version detection, and branch logic are **removed (no backward compatibility with 1.5.x)**
- Titles pass through `buildExportHTML({ title })`; the regex fallback was deleted
- Dependency pinned to `^2.7.8-rc.1`

Verified by dual smoke tests: exports carry exactly the 27 contract live variables with zero dead-variable / `--seed-*` leakage, mermaid renders as Pele SVG with offline-resolvable `var(--pele-*)`, and block math exports as full KaTeX.

### 📦 Upgrade

`npm install` resolves the new dependency; theme files need no changes.

---

## Version 0.5.0 (2026-10-25) — ColaMD 2.7.7 Support 🎨

> **Verified against the published `@bytechain.cn/colamd@2.7.7` npm package**: all 16 themes are fully contract-compatible, and the design quality of 10 themes has been brought to zero paradigm errors.

### 🎨 Theme Quality Overhaul

**10 themes optimized to pass every paradigm rule (0 errors):**

| Theme | Fix |
|-------|-----|
| `colly` / `salvator-blog` / `meeting-minutes` | Panel hierarchy inverted → `--seed-panel-alt` deepened for a proper 2-step contrast |
| `swiss-design` | Border vs panel-alt lightness gap widened to 3 steps |
| `shimo-theme` | Panels now neutral grey; accent saturation raised to 83% (`#2a6bf2`) |
| `elegant` | Brick accent saturation 55% → 70% (`#b0401f`); hardcoded rgba values synced |
| `guizang` | Beige panels moved to neutral warm grey (fixes NT-02 hue drift) |
| `pixso-design` | Accent saturation 56% → 76% (`#4f46e5`); 6 gradients/borders migrated from `#6366f1` |
| `trae-blue` | Accent saturation 70% → 85% (`#2563eb`); panels neutralized |
| `forest-ink` | Accent saturation raised (`#356b44`); text greys re-tinted onto the ink-green hue axis |

Intentional warnings kept: the low-saturation scholarly accents of the academic trio, and meeting-minutes' pure-black accent (Swiss-minimal signature).

**Removed**: the legacy pre-2.7 theme (`body.theme-custom` root block, 58 dead variables, mojibake filename) — it had no effect under 2.7.7.

### ✅ 2.7.7 Compatibility Audit

Audited against the actual published npm package (`@bytechain.cn/colamd@2.7.7`):

- **Class hooks**: zero drift — every `.cm-md-*` class used by our themes exists among the 49 hooks in the 2.7.7 renderer CSS
- **Live variables**: the 14 core + 4 typography variables and all 9 `--pele-*` overrides are consumed by 2.7.7
- **Injection**: the 2.7.7 app appends custom theme CSS to `document.head` (`applyTheme`), so `:root` declarations cascade correctly
- **Contract version references** across the CLI, validators, and generator unified to 2.7.7

### 🛡️ Export Pipeline Guard

The npm `@bytechain.cn/colamd@2.7.7` package is the **Electron app distribution** — it no longer ships `dist/lib/colamd-renderer.js`, the library entry our HTML/PDF export pipeline needs. The CLI therefore keeps `@bytechain.cn/colamd@^1.5.2`, and `renderer.ts` now detects a 2.x install and fails with a clear downgrade instruction instead of a generic "Cannot find renderer" error.

Two related export fixes verified by smoke test:

- **Built-in theme resolution** — `-t elegant` previously let the 1.5.x renderer apply its own pre-2.7 built-in palette (`#c44b2b`); it now loads our `themes/elegant.css` (2.7.7 contract) first. Registered custom themes and direct `.css` paths were already correct.
- **Body-variable bridge** — the 1.5.x base CSS declares theme variables on `body`, overriding `:root` inheritance; the pipeline mirrors the theme's `:root` declarations onto `body` at injection time. Theme files themselves remain `:root`-only per the 2.7.7 contract.

> Theme files need no changes for the 2.7.7 app — import them via **Theme > Import Theme** or drop them into `~/.colamd/themes/`.
> Note: the app now ships its own built-in `elegant` theme; if you import our `elegant.css` into the app, consider renaming the file (e.g. `elegant-brick.css`) to avoid a name clash.

### 🔧 Housekeeping

- Fixed `package-lock.json` root manifest drift (`^2.0.0` → `^1.5.2`, matching `package.json`)
- Version bumped to **0.5.0**

### 📦 Upgrade

No breaking changes. Pull and rebuild:

```bash
git pull
npm install
npm run build
```

---


## Version 0.4.0 (2026-08-17) — DeepSeek Harness Integration 🤖

> **Multi-agent ecosystem update**: added DeepSeek Harness skill support and formalized 6-agent coverage.

### 🤖 AI Agent Update

**DeepSeek Harness Skill Support**
- Added `.dsh/skills/colamd-themes/SKILL.md` for DeepSeek Harness integration
- Build script now supports `bash skills/build-skills.sh dsh` target
- Consolidated multi-agent documentation across Claude Code, OpenCode, OpenClaw, Hermes, Trae, and DeepSeek Harness

### 🛠️ Improvements

- Standardized agent skill frontmatter with agent-specific metadata and command prerequisites
- Extended verification scripts (`DSH_SUPPORT_SUMMARY.md`, `test-dsh-skill.sh`)

---


## Version 0.3.3 (2026-08-26) — MCP Server & AI Agent Integration 🤖

> **AI ecosystem integration**: ColaMD-themes now connects to AI coding assistants via MCP protocol.
> **Chinese theme names now fully supported** — no more ASCII-only restriction.

### ✨ New Features

**MCP Server (Model Context Protocol)**
- Full MCP server implementation in `mcp-server/` directory
- 14 tools covering theme extraction, export, validation, and management
- Works with Chatbox, Cursor, Claude Desktop, Continue, and all MCP-compatible clients
- Quick setup via `npm run mcp` or configure in your MCP client settings

**Multi-Agent Skill Definitions**
- Added skill files for 5 AI coding agents:
  - Claude Code, OpenCode, OpenClaw, Hermes, Trae
- Auto-generated from `skills/colamd-themes/SKILL.md` via `build-skills.sh`

**Chinese Theme Name Support**
- Fixed CLI ASCII-only filter that stripped non-ASCII characters from theme names
- MCP server detects non-ASCII names and bypasses the filter using `-o` flag
- Tested with: `"我的主题"` -> `themes/我的主题.css` ✅

### 📦 Quick Start (MCP)

**Chatbox Configuration:**
```json
{
  "mcpServers": {
    "colamd-themes": {
      "command": "node",
      "args": ["D:/path/to/ColaMD-themes/mcp-server/dist/index.js"],
      "cwd": "D:/path/to/ColaMD-themes"
    }
  }
}
```

**Then in your chat:**
> "Extract a theme from https://example.com named 'My Theme'"

### 🛠️ MCP Tools Reference

| Category | Tool | Description |
|----------|------|-------------|
| Extraction | `extract_from_url` | Theme from web page |
| | `extract_from_docx` | Theme from Word doc |
| | `extract_from_pdf` | Theme from PDF |
| | `extract_auto` | Auto-detect source |
| Management | `list_themes` | List all themes |
| | `validate_theme` | Validate theme rules |
| | `check_fonts` | Check font availability |
| | `set_theme` | Register custom theme |
| Color | `list_color_systems` | 15 built-in palettes |
| | `list_mermaid_presets` | 3 Mermaid presets — *(removed in 0.7.1; diagrams are drawn by Pele with `--pele-*` variables)* |
| Export | `export_html` | Markdown to HTML |
| | `export_pdf` | Markdown to PDF |
| | `export_batch` | Batch export |

### 🔧 Migration

**No breaking changes** — fully backward compatible.

**New scripts available:**
```bash
npm run build:mcp    # Build MCP server only
npm run build:all    # Build CLI + MCP server
npm run mcp          # Start MCP server
```

---

## Version 0.3.2 (2026-05-29) — Theme Authoring Guide 📝

> **AI agent skill enhancement**: Added comprehensive CSS pitfall quick reference for reliable theme generation.

### 📝 AI Agent Skill Update

**CSS Pitfall Quick Reference**
- Added 6-topic theme authoring guide to all AI agent skill definitions:
  1. **Screen & Print Sync** — every SECTION 5 rule must mirror in SECTION 6 `@media print`
  2. **Body Text First-Line Indent** — correct selector chain: `body.theme-custom p, body.theme-custom #write > p`
  3. **Indent Exclusion** — prevent indent pollution in lists, tables, mermaid blocks, blockquotes, and figures
  4. **List Indentation** — use `margin-left: 2em` instead of `padding-left`; include `#editor .ProseMirror` selectors
  5. **Mermaid CJK Text Overflow** — ≤ 2 lines per node, `fontSize: 14px`, simplified text
  6. **Mermaid classDef Inheritance** — must explicitly declare `fill / color / stroke`
- References `academic-paper.css` and `swiss-design.css` as canonical examples
- Skill files affected: `.claude/skills/`, `.opencode/skills/`, `.openclaw/skills/`, `.hermes/skills/`, `.trae/rules/`, `.dsh/skills/colamd-themes/SKILL.md`

### 🔧 Changes

- Consolidated all unreleased changes from v0.3.1 into this patch release
- Updated CHANGELOG and version links for the 0.3.2 release

---

## Version 0.3.1 (2026-06-01) — Security & Stability Patch 🔒

> **Important**: This release contains critical security fixes and important stability improvements.
> **All users are strongly recommended to upgrade.**

### 🚨 Critical Security Fixes

**SSRF Vulnerability Patch (CVE-Level)**
- **Issue**: URL extractor was vulnerable to Server-Side Request Forgery attacks
  - Attackers could force the server to access internal network resources
  - Could expose sensitive internal services or cause denial-of-service
- **Fix**: Implemented comprehensive URL validation in [`url-extractor.ts`](src/extractors/url-extractor.ts):
  - ✅ Protocol whitelist: Only `http:` and `https:` allowed
  - ✅ Private network blocking: localhost, 10.x, 172.16-31.x, 192.168.x, 169.254.x
  - ✅ Clear error messages for blocked attempts
- **Impact**: Prevents unauthorized internal network access; protects against SSRF attacks

**Input Validation Hardening**
- **Issue**: No validation on custom CSS theme files before processing
  - Large files could cause memory exhaustion (OOM)
  - Invalid file formats could crash the process
- **Fix**: Added multi-layer validation in [`theme-store.ts`](src/theme-store.ts):
  - ✅ File extension check (must be `.css`)
  - ✅ Size limit enforcement (1MB maximum)
  - ✅ Content validity verification (minimum 10 characters)
  - ✅ Sanitized filename extraction (removes special chars, limits length)
- **Impact**: Prevents OOM attacks; ensures graceful error handling

### 🐛 Major Bug Fixes

**PDF Export Theme Not Applied**
- **Symptom**: Custom themes were ignored when exporting to PDF; documents rendered with default styling only
- **Root Cause**: Puppeteer's `emulateMediaType("screen")` forced browser into screen mode, causing CSS `@media print { ... }` rules to be completely ignored
- **Fix**: Removed screen media type emulation in [`renderer.ts`](src/renderer.ts); allows default print mode where all `@media print` styles apply correctly
- **Result**: PDF exports now render with full theme fidelity — colors, fonts, backgrounds, spacing, and all visual styling correctly applied

**Puppeteer Resource Leak**
- **Symptom**: Zombie Chromium processes left running after export operations completed
- **Cause**: Page objects not explicitly closed before browser termination
- **Fix**: Explicit page cleanup in [`renderer.ts`](src/renderer.ts#L150-L155) close() method
- **Result**: Clean process shutdown; no resource leaks

**CLI Version Display Incorrect**
- **Symptom**: `colamd-themes --version` always showed "0.2.0" regardless of actual version
- **Cause**: Hardcoded version string in CLI initialization
- **Fix**: Dynamic version reading from [`package.json`](package.json) via [`getPackageVersion()`](src/cli.ts)
- **Result**: Accurate version display matching published package version

### ⚡ Performance Improvements

**Async I/O Migration**
- **Before**: Synchronous file operations (`readFileSync`, `writeFileSync`) blocked event loop during theme configuration
- **After**: All theme store operations now use async API (`fs/promises`)
- **Benefit**:
  - Non-blocking configuration reads/writes
  - Improved responsiveness during batch exports
  - Better scalability for concurrent operations
- **Files Updated**: [`theme-store.ts`](src/theme-store.ts)

**Template Cache Management**
- **Before**: Single global template variable; recompiled on every call after first use; no size limits
- **After**: Sophisticated cache system with three-layer invalidation:
  1. **LRU Eviction**: Maximum 10 cached templates (evicts oldest when full)
  2. **TTL Expiration**: Automatic expiry after 30 minutes of inactivity
  3. **mtime Detection**: Auto-invalidates when source template file is modified on disk
- **Benefit**:
  - ~90% reduction in template compilations for repeated operations
  - Stable memory usage in long-running processes
  - Fresh templates automatically loaded after updates
- **Files Updated**: [`generator.ts`](src/generator.ts)

### 🛠️ Code Quality Enhancements

**Unified Error Handling System**
- **New Module**: [`cli-utils.ts`](src/utils/cli-utils.ts)
- **Features**:
  - `CLIError` class: Structured errors with code, message, and cause chain
  - `ErrorCode` enum: Standardized categories (FILE_NOT_FOUND, THEME_ERROR, RENDER_ERROR, INVALID_INPUT, UNKNOWN)
  - Consistent error propagation across all commands
- **Impact**:
  - Better debugging experience with detailed error context
  - Consistent user-facing error messages
  - Easier error tracking and logging
  - Process exits with meaningful exit codes

**Code Deduplication**
- **Extracted Utilities**:
  - `resolveInputPath(input)`: Validates existence, converts relative→absolute paths
  - `resolveOutputPath(input, output?, ext?)`: Smart output path derivation
  - `getDocumentTitle(filePath)`: Extracts clean document title from path
- **Impact**:
  - Eliminated duplicate path resolution logic across 4+ command handlers
  - Single source of truth reduces maintenance burden
  - Consistent behavior across all export commands

### 📊 Metrics & Benchmarks

| Metric | v0.3.0 | v0.3.1 | Improvement |
|--------|--------|--------|-------------|
| **Security Vulnerabilities** | 2 Critical | 0 Known | ✅ Resolved |
| **Memory Usage (100 files)** | Unbounded | Stable | ✅ Predictable |
| **Template Compilations** | ~100 per batch | ~10 max | ⚡ 90% fewer |
| **Event Loop Blocking** | Frequent sync I/O | Minimal async ops | ⚡ Responsive |
| **Error Consistency** | Mixed patterns | Unified codes | ✅ Maintainable |
| **Zombie Processes** | Possible leak | Clean shutdown | ✅ Reliable |

### 🔧 Migration Guide

**For Most Users**: No action required! This is a drop-in replacement.

**Breaking Changes**: None — fully backward compatible.

**API Changes** (for programmatic usage):
```typescript
// Before (v0.3.0): Sync API
import { resolveTheme } from '@bytechain.cn/colamd-themes';
const theme = resolveTheme('elegant'); // Sync

// After (v0.3.1): Async API
import { resolveTheme } from '@bytechain.cn/colamd-themes';
const theme = await resolveTheme('elegant'); // Async
```

**New Error Handling** (recommended):
```typescript
import { CLIError, ErrorCode } from '@bytechain.cn/colamd-themes';

try {
  await exportHTML(document, { theme: 'custom' });
} catch (error) {
  if (error instanceof CLIError) {
    console.error(`Error ${error.code}: ${error.message}`);
    // Handle specific error types
    switch (error.code) {
      case ErrorCode.FILE_NOT_FOUND: /* ... */ break;
      case ErrorCode.THEME_ERROR: /* ... */ break;
      case ErrorCode.RENDER_ERROR: /* ... */ break;
      default: /* ... */ break;
    }
  }
}
```

### ✅ Testing Recommendations

After upgrading, verify these critical scenarios:

1. **Security Test**:
   ```bash
   # Should be blocked (private network)
   cthemes from-url "http://localhost:3000" --name test
   
   # Should be blocked (invalid protocol)
   cthemes from-url "ftp://example.com/file.css" --name test
   
   # Should work (public HTTPS)
   cthemes from-url "https://example.com" --name my-theme
   ```

2. **PDF Export Test**:
   ```bash
   # Verify themes now apply correctly
   cthemes export-pdf doc.md -t elegant -o test.pdf
   open test.pdf  # Check styling is applied
   ```

3. **Version Display Test**:
   ```bash
   # Should show 0.3.1
   cthemes --version
   ```

4. **Large File Protection Test**:
   ```bash
   # Create a large CSS file (>1MB)
   dd if=/dev/urandom of=large-theme.css bs=1024 count=1100
   
   # Should fail gracefully
   cthemes set-theme big --css large-theme.css
   ```

### 📝 Full Changelog

For complete details on all changes, see [CHANGELOG.md](./CHANGELOG.md).

---

## Version 0.3.0 (2026-06-01)

### 📦 Package Name Change

**Migrated to Scoped Package**
- Package name changed from `colamd-themes` to **`@bytechain.cn/colamd-themes`**
- Belongs to the `@bytechain.cn` organization ecosystem
- Consistent with dependency `@bytechain.cn/colamd`

**New Short CLI Command**
- Added `cthemes` as a short alias for `colamd-themes`
- Both commands are fully equivalent and interchangeable
- Recommended for frequent use: shorter to type, same functionality

### 🎨 New Themes

**Trae Blue Theme**
- Modern blue color scheme optimized for technical documentation
- Enhanced readability with carefully tuned contrast ratios
- Perfect for developer guides, API documentation, and code-heavy content

**Forest Ink Theme**
- Nature-inspired dark green palette with elegant ink aesthetics
- Sophisticated design suitable for long-form reading and literary content
- Unique visual identity that stands out from traditional themes

### ✨ Improvements

**Enhanced Swiss Design Theme**
- Refined typography with improved spacing and line heights
- Better color contrast for enhanced accessibility
- Polished overall visual appearance

**Better Developer Experience**
- **Absolute Path Support**: Use full file paths in all CLI commands — no more relative path confusion
  ```bash
  cthemes export-html /full/path/to/document.md -t elegant -o output.html
  ```
- **Interactive Previews**: New HTML preview files for colly and salvator-blog themes
- **Build Process**: Fixed template file copying to ensure reliable distributions

### 🧹 Housekeeping

- Removed system files (`.DS_Store`) from repository

---

## Version 0.2.0 (2026-05-25)

### 🚀 Major Upgrade: v3.0 Design System

**Complete Paradigm Overhaul**
- Implemented ColaMD's new v3.0 seed palette architecture
- **15 predefined palettes** across 5 color families:
  - Morandi (soft, muted tones)
  - Macaron (pastel, playful)
  - Nordic (cool, minimalist)
  - Vintage (warm, retro)
  - Mint (fresh, vibrant)
- **Auto-derived semantic mapping**: Design tokens automatically generate consistent color relationships
- **Mermaid Integration**: 3 diagram presets with 20 customizable variables *(removed in 0.7.1; Pele's 9 `--pele-*` variables take over)*

### 📚 Academic Focus

**New Academic Style Theme**
- Specialized formatting for research papers and scholarly documents
- Optimized typography for citations, references, and structured content
- Follows academic publishing conventions

**Redesigned Academic Paper Theme**
- Restructured to comply with v3.0 paradigm specifications
- Improved consistency with other themes in the ecosystem

### 🔧 Under the Hood

**Refactored Extractors**
- **URL Extractor**: Advanced CSS parsing with specificity-aware style resolution
- **DOCX Extractor**: Enhanced Word document style mapping via mammoth
- **PDF Extractor**: Multi-layer heuristic analysis for better metadata extraction
- **Auto-Detection**: Smarter source type identification

**Validation Engine**
- WCAG 2.1 compliance checking built-in
- 15+ design constraint rules with auto-fix suggestions
- Contrast ratio and luminance calculations

---

## Version 0.1.0 (2026-05-22) — Initial Release 🎉

### Core Features

**Theme Extraction from Any Source**
- **Web Pages**: Fetch URLs and extract CSS styling automatically
- **Word Documents**: Import `.docx` files and preserve document styles
- **PDF Files**: Analyze PDF typography and generate matching themes
- **Smart Detection**: Automatically identifies source type

**Professional Export Capabilities**
- **HTML Export**: Standalone documents with embedded themes
  - Full Mermaid diagram rendering
  - KaTeX math formula support
  - Responsive layout with print optimization
- **PDF Export**: High-quality PDF generation via Chromium
  - Pixel-perfect theme reproduction
  - Custom page formats (A4, Letter, etc.)
  - Batch processing for multiple files

**Complete Theme Management**
- Built-in theme library (light, dark, elegant, newsprint)
- Custom theme registration from CSS files
- Default theme configuration
- Easy switching between themes

**Developer-Friendly CLI**

```bash
# Extract theme from any source (use `colamd-themes` or short alias `cthemes`)
cthemes extract source.docx --name my-theme

# Export with beautiful styling
cthemes export-html doc.md -t elegant -o output.html
cthemes export-pdf doc.md -t dark --format A4 -o output.pdf

# Batch process entire directories
cthemes export docs/ --format pdf -t elegant -d output/

# Manage your themes
cthemes list
cthemes validate themes/my-theme.css
cthemes set-theme my-brand --css custom.css --default
```

### Technology Stack

- **TypeScript**: Type-safe implementation with full IDE support
- **css-tree**: Robust CSS parsing and analysis
- **mammoth**: Reliable DOCX processing
- **puppeteer**: Accurate PDF rendering
- **handlebars**: Flexible template engine
- **commander**: Intuitive CLI framework

### Perfect For

✅ Technical documentation teams needing consistent branding
✅ Content creators exporting Markdown to professional formats
✅ Developers building documentation pipelines
✅ Anyone wanting beautiful, themed Markdown output

---

## Quick Start

```bash
# Install
git clone https://github.com/byteuser1977/ColaMD-themes.git
cd ColaMD-themes
npm install
npm run build

# Try it out (use either command)
cthemes export-html README.md -t trae-blue -o preview.html
open preview.html
```

## Links

- **Documentation**: [README.md](./README.md)
- **Chinese Documentation**: [README_CN.md](./README_CN.md)
- **Changelog**: [CHANGELOG.md](./CHANGELOG.md)
- **Issues**: [GitHub Issues](https://github.com/byteuser1977/ColaMD-themes/issues)
- **Contributing**: Pull requests welcome!

---

*Last updated: 2026-10-25*
