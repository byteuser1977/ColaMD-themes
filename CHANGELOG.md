# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.8.34] - 2027-01-02

### Added — Online theme preview gallery

- Official website adds a bilingual live gallery at `https://colamd-themes.traesite.cn/themes` and `/en/themes/`: 70 theme cards in a responsive lazy-loaded iframe grid, with search plus light/dark filters, linking from the homepage navigation and theme-wall sections in both languages.
- Gallery previews reuse the DSH preview route when configured through `?api=<base>`: `?api=/api/bytechain/colamd-themes` resolves `/preview?theme=<id>&mode=document&width=<w>`, while `?api=/api` resolves `/api/preview?theme=<id>&mode=document&width=<w>`. The measured card width is clamped to 320–1600 and passed as the existing `width` parameter. On the static site (no API route) cards fall back to the existing `demo/<id>.html` pages with an embedded preview stylesheet, so no server-side storage is required.
- Every card offers "Copy CSS" (loads the generated `/themes/css/<id>.css` contract stylesheet and copies it) and "Import in DSH" (copies `/theme import https://colamd-themes.traesite.cn/themes/css/<id>.css`), with the command snippet also visible on the card.
- DSH `/theme` slash command now accepts `/theme import <url> [name]`: downloads an HTTP(S) theme CSS (≤1 MB, 15 s timeout), validates and stores it through the same shared pipeline as `POST /theme-import` under `themes/custom/<id>.css`, then selects the imported theme in the shared UI state. Invalid URLs, non-HTTP schemes, HTTP errors, missing `:root`, unsafe CSS and built-in name conflicts return readable errors.
- `scripts/build-themes-gallery.mjs` generates both gallery pages, copies all theme CSS assets to `themes/css/` and appends `/themes/` + `/en/themes/` entries to `sitemap.xml`.
- Tests: `tests/site-gallery.test.mjs` covers bilingual card/CSS/sitemap generation; `tests/dsh-commands.test.mjs` covers `/theme import` validation, download/storage/apply and error paths. Version metadata updated for 0.8.34.

## [0.8.33] - 2026-12-31

### Added — Iconify icon inlining

- Inline `:icon-<collection>:<name>:` tokens (for example `:icon-material-symbols:home:`, `:icon-mdi:rocket-launch:`, `:icon-lucide:zap:`) into slide decks, documents, and DSH previews, resolved on demand from the Iconify API (`https://api.iconify.design`) and cached locally on disk for offline reuse.
- Token parser (`parseIconTokens` / `parseIconToken` / `replaceIconTokens` in `src/slides-markdown.ts`) skips YAML frontmatter, fenced code blocks, inline code spans, HTML comments, and backslash-escaped tokens; malformed names such as `:icon-mdi:Bad_Name:` or `:icon-:home:` never match and remain plain text.
- Local SVG cache defaults to `~/.colamd-themes/icons/` (override with `--icon-cache <dir>`, `COLAMD_ICON_CACHE`, or the `cacheDir` option). Raw `currentColor` SVGs are cached and colorized per export, so cached icons follow theme changes without re-downloading. IPv4 HTTP transport avoids IPv6 route stalls against `api.iconify.design`.
- New flags `--icon-cache <dir>` and `--offline` on `export-slides`, `export-html`, `export-pdf`, `export-pptx`, batch `export`, `ppt`, and `export-docx`. MCP tools `export_html`, `export_pdf`, `export_pptx`, `ppt`, and `export_slides` accept `offline` and `iconCache` parameters. DSH `/export` accepts `offline` and `iconCache` in the JSON body.
- Theme token `--slide-icon-color` (default `var(--link-color)`) and 1em icon sizing rules in `src/templates/slides.css` and export CSS. `--slide-icon-color` is registered in `SLIDE_TOKENS` as a ColaMD-themes extension token alongside the 31 upstream tokens. Resolved theme icon color is baked into inlined SVG data URLs so icons follow theme colors across HTML, PDF, and slide paper.
- One shared inline pipeline across surfaces: ColaMD CM6 exports (HTML / document PDF / 16:9 slide PDF via `renderer.ts`), DSH live preview / fullscreen present / `renderSlidesDocument` / `renderThemePreviewDocument` (via a pre-resolved `icons` map in `renderInline`), and DSH PDF export all consume `resolveMarkdownIcons` from `src/iconify.ts`.
- PPTX export (`export-pptx`, DSH `pptx`) uses the same SVG resolution and cache: standalone icon lines are rasterized to 128×128 PNG via headless Chromium and embedded as native PPTX media (`ppt/media/*.png`), while inline icon tokens inside mixed text runs are stripped cleanly without leaving raw token syntax in slides.
- Offline and failure behavior: `--offline` never touches the network. Malformed tokens and HTTP 404 (unknown) icons degrade to literal `:icon-…:` text without failing the export. An offline cache miss or network failure with no cached copy throws a readable `IconifyError` (reported as a clean CLI error or HTTP 503/JSON error) before any PDF/HTML/PPTX output file is written, so no half-rendered artifacts are produced.
- SVG payloads are sanitized through the shared whitelist sanitizer: `<script>` / `<foreignObject>` / `javascript:` payloads are rejected and event-handler attributes stripped. `data:image/svg+xml` is now accepted for `<img src>` in `isSafeUrl` (links remain blocked).
- Package root re-exports the icon API (`resolveMarkdownIcons`, `inlineIconTokensInMarkdown`, `rasterizeIconSvgsToPng`, `parseIconTokens`, `parseIconToken`, `replaceIconTokens`, `IconifyError`, and related types/constants).
- Tests: 13 new cases in `tests/iconify.test.mjs` covering token syntax/code exclusion, cache hit and re-coloring, 404 and malformed-name degradation to text, SVG sanitization, offline cache-miss errors without partial files (including CLI `export-slides` end-to-end), PPTX PNG media embedding, DSH preview/document icon inlining, and CLI flag exposure. README / README_CN, bilingual wiki `Exporting` / `CLI-Reference` / `Slides-and-PPT` pages, bundled skill mirrors, and version metadata updated for 0.8.33.

## [0.8.32] - 2026-12-30

### Added — Tagged PDF / PDF/UA accessible export

- `--tagged` on `export-pdf`, `export-slides`, `ppt`, batch `export` and `check-pdf`: export a tagged (accessible) PDF carrying `/MarkInfo << /Marked true >>`, `/StructTreeRoot` and semantic structure (heading hierarchy, paragraphs, lists, tables, links). Off by default — untagged exports keep the existing pipeline unchanged (no explicit `tagged` pass and no pdf-lib post-processing).
- New `src/tagged-pdf.ts`: `inspectPdfStructure()` walks the PDF structure tree; `finalizeTaggedPdf()` uses pdf-lib after Chromium printing to guarantee `/MarkInfo`, `/StructTreeRoot`, `/Lang` (`zh-CN` for CJK content, `en` fallback) and `/ViewerPreferences /DisplayDocTitle`, and injects a fallback structure tree derived from the Markdown source (heading levels / paragraphs / lists / tables / links) when the host Chromium does not emit native tagging.
- `src/pdf-check.ts`: new PDF-07 rule — structure tags are a MUST when `--tagged` is expected, skipped heading levels (H1 → H3) are a SHOULD; `checkExportedPdf` and `--json` now report `tagged: true/false`.
- CLI / MCP / DSH passthrough: `export-pdf` / `export-slides` / `ppt` / `export` / `check-pdf` accept `--tagged`; MCP `export_pdf`, `export_slides`, `ppt`, `check_pdf` and `export_document` accept `tagged`; DSH native `export_document` adds an optional `tagged` parameter, `/export <format> --tagged` and the `/export` HTTP payload accept `tagged`.
- `tests/tagged-pdf.test.mjs`: Markdown structure scanning, untagged detection, fallback tree injection + idempotency, PDF-07 MUST/SHOULD cases, and `--tagged` CLI help exposure; `tests/dsh-tools.test.mjs` asserts the native `export_document` schema exposes `tagged`.
- README / README_CN, bilingual wiki `Exporting` and `CLI-Reference` pages, bundled skill mirrors, version metadata (`package.json`, `mcp-server/package.json`, both lockfiles) updated for 0.8.32.

### Notes

- Native tagging comes from Chromium's semantic DOM print (`tagged: true`); the pdf-lib fallback tree is a minimal safety net (semantic tags without per-glyph MCIDs). `--tagged` covers structure and PDF metadata only — colour contrast, image alt text and reading order of complex slide layouts still need author review.

### Verified

- `npm run build:all`; `npm test` passes 68 / 68 cases; `npm run check:all` passes.

## [0.8.31] - 2026-12-28

### Changed

- `engines.dsh` widened from `>=0.3.0-rc.4 <0.4.0-0` to `>=0.3.0-rc.1 <0.4.0-0`. The host packages this plugin consumes (`dsh-commands`, `dsh-tools`, `dsh-skill`, `dsh-host-webserver`) are byte-identical from `0.3.0-rc.1` through `0.3.0-rc.4`, and `dsh-base` loads `dsh-commands` / `dsh-tools` from `0.3.0-rc.1` onward, so slash commands and native tools work on `0.3.0-rc.1` / `0.3.0-rc.2` hosts as well. `0.2.x`, `0.3.0-alpha.1` and `0.4.0+` remain outside the window.
- The DSH compatibility test matrix now asserts `0.3.0-rc.1` … `0.3.0-rc.5` / stable `0.3.x` pass while `0.2.x`, `0.3.0-alpha.1`, and `0.4.0+` fail.
- README / README_CN, bilingual wiki `DSH-Plugin-and-MCP` pages, and ROADMAP updated to describe the `0.3.0-rc.1+` host window and the byte-identical host package evidence.

### Verified

- `npm test` passes 47 / 47 cases; `npm run check:all` and `npm run check:docs` pass.

## [0.8.30] - 2026-12-28

### Added — DSH native tools (`list_themes`, `apply_theme`, `export_document`)

- DSH host entry (`src/dsh-plugin.ts`) registers three model-callable tools through the optional `ctx.tools.register(defineTool(...))` service. `tools` is deliberately kept out of hard `inject`: older hosts without the service skip registration silently, and registration failures degrade to a warning without affecting skill registration, HTTP routes, slash commands, or the CLI bins.
- `list_themes` returns the live catalog as `{ ok, count, selected, themes: [{ id, title, tone, group }], message }` and renders a readable `id — title [tone/group]` list marking the current selection; an optional `themesDir` overrides the bundled catalog.
- `apply_theme` takes a required `id`, validates it against the catalog, persists the selection to `~/.colamd-themes/dsh-ui.json`, and returns `{ ok, id, title, tone, group, message }`; unknown ids return `ok: false` with a readable bilingual error.
- `export_document` takes `format` (`pdf` / `docx` / `pptx`), optional `mode` (`document` / `slides`; default `document`, `pptx` defaults to `slides`), `markdown`, and optional `title`; exports with the current theme into `~/.colamd-themes/exports/` and returns `{ ok, format, mode, theme, title, filename, path, message }`. `pptx` requires `slides`, `docx` requires `document`, and empty markdown or missing Chromium return `ok: false` with readable hints.
- Shared implementation module `src/theme-agent-tools.ts` is the single source for catalog listing, selection persistence, and markdown export, used by the DSH native tools, the `/theme` + `/export` slash commands, and the MCP server. The MCP server now exposes the same `list_themes` (switched to the shared implementation), `apply_theme`, and `export_document` tools (20 → 22 tools).
- Tool schemas are fixed (name / description / parameters do not embed the theme list, preserving KV-cache prefixes). `@deepseek-ai/dsh-tools` is imported dynamically; when the host package is not resolvable from the plugin install (profile installs), a built-in schema compiler equivalent to `defineTool` is used. Tool disposers are combined with route and command disposal in `apply()`.
- Added ambient type declarations in `src/types/dsh-tools.d.ts` for `@deepseek-ai/dsh-tools`.
- Host requirement: native tools and slash commands need a DSH build exposing `ctx.tools` / `ctx.commands` (verified on `0.3.0-rc.4` / `0.3.0-rc.5`). `engines.dsh` is converged to `>=0.3.0-rc.4 <0.4.0-0`, so older hosts are rejected by the DSH install gate; hosts that lack the optional services still skip registration silently.
- `tests/dsh-tools.test.mjs`: tool registration / names / descriptions / parameter and output schemas / disposer / unchanged `inject`; missing or failing `tools` service degradation; real execution of `list_themes`, `apply_theme`, and DOCX / PPTX `export_document`; and an MCP stdio regression asserting 22 tools plus shared `list_themes` / `apply_theme` / `export_document` calls.
- README / README_CN plugin and MCP sections, bilingual wiki `DSH-Plugin-and-MCP` pages (new Native tools section), version sync (`package.json`, `mcp-server/package.json`, both lockfiles), ROADMAP, CHANGELOG, and RELEASENOTE updated for 0.8.30.

### Changed

- `engines.dsh` narrowed from `>=0.2.0-rc <0.4.0-0` to `>=0.3.0-rc.4 <0.4.0-0`, converging the supported host window on the DSH builds that provide slash commands and native tools. The compatibility test matrix now asserts `0.3.0-rc.4` / `0.3.0-rc.5` / stable `0.3.x` pass while `0.2.x`, `0.3.0-rc.3` and earlier, and `0.4.0+` fail.

### Fixed

- Optional `commands` and `tools` services are now resolved through Cordis's inject-free `ctx.get(name)` accessor instead of direct property reads (`ctx.commands` / `ctx.tools`). On real Cordis hosts, reading a service that is not listed in `inject` throws `cannot get property "commands" without inject`, which previously aborted profile startup in DSH Desktop. Missing services still skip registration silently, and `apply()` additionally wraps command registration in the same fault-tolerant guard used for tools.

### Verified

- `npm run build:all` passes; `npm test` passes 47 / 47 cases (4 new DSH native tool cases).
- `npm run check:all` passes (60-theme contract, version/document consistency, 72 DESIGN.md checks, reverse DESIGN.md verification); bilingual wiki sync (12 pairs) and `scripts/check-pack.js` (271 files packed) pass.
- Native tools return the live catalog, persist theme selection, and produce valid DOCX / PPTX archives; the MCP stdio server exposes 22 tools and shares the same implementation.

## [0.8.29] - 2026-12-27

### Added — DSH slash commands (`/theme`, `/export`)

- DSH host entry (`src/dsh-plugin.ts`) registers `/theme` and `/export` through the optional `ctx.commands.register` service. `commands` is deliberately kept out of hard `inject`: older hosts without the service skip registration silently, and a failing `register` call degrades to a warning without affecting skill registration, HTTP routes, or the CLI bins.
- `/theme <id>` validates the id against the live theme catalog, writes the selection to `~/.colamd-themes/dsh-ui.json`, and returns the chosen id/title; `/theme list` prints every catalog theme as `id — title` with the current selection marked and the live catalog count; unknown ids and missing arguments return readable bilingual errors.
- `/export <pdf|docx|pptx|slides>` exports the most recently previewed/exported document with the currently selected theme into `~/.colamd-themes/exports/` and returns the output path. It reuses the same export pipeline as `POST /export` (PDF pre-renders mermaid blocks first; `pptx` maps to slide PPTX, `slides` to the 16:9 slide PDF). The host caches the latest document from `/render`, `/present`, and `/export` requests; missing documents, invalid formats, and Chromium-less PDF attempts return readable errors instead of throwing.
- Client selection sync: the DSH web UI re-reads `/selection` on window `focus` / `visibilitychange` so `/theme` takes effect in an already-open window without reload; in-flight local selection writes are never overwritten by the sync.
- Command disposal is combined with HTTP route disposal in `apply()`; result copy is bilingual Chinese / English and aligned with the client locale terminology. Internal env overrides `COLAMD_THEMES_DSH_STATE` and `COLAMD_THEMES_EXPORT_DIR` allow isolated tests while defaulting to `~/.colamd-themes/`.
- Host requirement: slash commands need a DSH build exposing `ctx.commands` (verified on `0.3.0-rc.4` / `0.3.0-rc.5`); DSH `0.2.x` hosts remain installable and silently skip command registration while the UI, skill, and CLI keep working.
- `tests/dsh-commands.test.mjs`: command registration / name compliance / metadata, legacy-host and broken-registry degradation, `/theme list`, `/theme` persistence, `/export` argument + missing-document errors, and DOCX/PPTX exports written from a document cached via the `/render` route.
- README / README_CN plugin sections, bilingual wiki `DSH-Plugin-and-MCP` pages, version sync (`package.json`, `mcp-server/package.json`, both lockfiles), CHANGELOG, and RELEASENOTE updated for 0.8.29.

### Verified

- `npm run build:all` passes; `npm test` passes 43 / 43 cases (6 new DSH command cases).
- `npm run check:all` passes (60-theme contract, version/document consistency, 72 DESIGN.md checks, reverse DESIGN.md verification); bilingual wiki sync and `scripts/check-pack.js` pass.
- `/theme list` returns all catalog entries; `/theme elegant` persists to the state file; DOCX/PPTX exports from the cached preview document produce valid ZIP-based files; PDF export was smoke-tested when Chromium is available and otherwise returns a readable hint.

## [0.8.28] - 2026-12-27

### Added — DESIGN.md bidirectional bridge

- `export-design-md [theme] [-t <theme>] [-o design.md] [--spec-version <version>]`: exports any theme (built-in, registered custom, or `.css` path; omit for the configured default) as a DESIGN.md document for AI coding agents (Claude Code / Cursor / Windsurf …). The YAML frontmatter carries all 27 live variables across `colors` / `typography` / `spacing` / `diagram` (`--pele-*` under `diagram`) and is parseable by `js-yaml` / `gray-matter`; generated prose follows (overview, tone, usage guidance, token reference, ColaMD 2.8 contract constraints). `--spec-version` labels the draft spec version (default `2026-04`).
- `from-design-md <file.md>`: imports a DESIGN.md as a ColaMD 2.8.5 contract theme; `extract <file.md>` auto-detects `.md` input. Every token present in the file is carried verbatim through the generator (`liveTokens` override) so CSS → DESIGN.md → CSS is lossless; `var()` references are resolved on export, missing tokens fall back to ColaMD defaults with warnings, and low-contrast palettes emit WCAG `CR-*` warnings instead of failing.
- Shared DESIGN.md token mapping module (`src/design-md.ts`): 27 live variables ↔ `colors` / `typography` / `spacing` / `diagram`, alias-tolerant key lookup, seed palette derivation with luminance-ordering / hue-axis sanitisation, and `validateDesignMd` (`DESIGN-01`…`DESIGN-05`: YAML/shape, unsafe values, missing tokens, `pt` units, font stack hygiene).
- External extraction pipeline (`from-url` / `from-html` / `from-docx` / `from-pdf` and `extract` for those sources) now routes through DESIGN.md: the extracted style is written to a sibling `<name>.design.md`, validated with `validateDesignMd`, and the final CSS is generated from those DESIGN.md tokens. `MUST` / `MUST_NOT` failures abort before any CSS is written; `validate <file.design.md>` validates a DESIGN.md standalone.
- Repository ships the full pre-generated DESIGN.md collection under `design-md/`: 60 contract themes in `design-md/themes/` and 12 built-in themes in `design-md/builtin/`. Added `npm run design:md` to regenerate the collection, `npm run check:design` to validate every file with `validateDesignMd`, and `npm run verify:design` to reverse every DESIGN.md back into CSS and verify 27/27 live variables match the source CSS with 0 CSS contract failures (supports `--out <dir>` to write the reverse CSS files). Both checks run in `npm run check:all`; the folder is packaged through the `files` whitelist and `./design-md/*` export.
- MCP tools `export_design_md` and `extract_from_design_md` (18 → 20 tools); README / README_CN command and MCP tool tables, wiki pages (EN / ZH) and skill mirrors updated.
- `tests/design-md.test.mjs`: 27-variable coverage across all shipped and built-in CSS files, three Chinese-font DESIGN.md fixtures validated with 0 MUST / MUST_NOT, CSS → DESIGN.md → CSS round-trip idempotency, missing-field fallback, invalid input errors, `validateDesignMd` rule coverage, external HTML extraction via DESIGN.md, shipped `design-md/` collection freshness + validation + reverse-to-CSS consistency, and MCP tool registration.

### Changed

- `generateCss` keeps explicit `style.liveTokens` overrides verbatim instead of re-deriving them from the seed palette, and skips the legacy palette → seed remap when overrides are present.
- Added `js-yaml` as a direct dependency for DESIGN.md parsing.

### Verified

- `npm run build:all` passes; `npm test` passes 37 / 37 cases (10 new DESIGN.md cases).
- All 60 shipped contract CSS files plus 12 built-in `themes/core` CSS files export to DESIGN.md with all 27 live variables; the 72 files under `design-md/` pass `npm run check:design` with 0 MUST / MUST_NOT failures (32 non-blocking DESIGN-05 SHOULD font-stack hints).
- `npm run verify:design` reverses all 72 DESIGN.md files back to CSS: 27/27 live variables match the source theme CSS on every file and all 72 reverse CSS outputs pass the 2.8.5 contract with 0 MUST / MUST_NOT failures.
- Three DESIGN.md fixtures with Chinese font stacks import and pass `cthemes validate` with 0 MUST / MUST_NOT findings; consistency and wiki sync checks pass.

## [0.8.27] - 2026-12-26

### Added — DSH 0.3.0-rc.4 / rc.5 compatibility matrix

- The DSH compatibility test matrix now explicitly covers the newest published DSH builds: `0.3.0-rc.4` (npm `latest`, 2026-12-17, Bash tool parameter compatibility) and `0.3.0-rc.5` (npm `next`, 2026-12-23, pwsh tool parameter compatibility + foreground-to-background status display). Both already pass the existing `engines.dsh` / peer window because they share the `0.3.0` tuple that `^0.3.0-alpha` already covers — no semver range relaxation was required.
- The matrix also pins the intentional rejection of `0.4.0-alpha.1` (npm `alpha`, 2026-12-23). That pre-release carries Cordis breaking changes (association-service separator `.` → `:`, `ctx.on()` / `ctx.once()` tightened to `EventOptions` objects), an Agent interface refactor (`AgentFactory.start`, removal of `agentCarrier` / `parentAgentOptionsForDelegation`, `agent/request-finish` replaces `agent/request-error`) and tool removals (`workflow`, Ralph, subagent structured-output protocol, `@deepseek-ai/dsh-agent-tool-presentation`). None of these touch the surface this plugin consumes (`ctx.skills.registerProvider`, `ctx.webServer.register`, `ctx.logger?.warn`), and the existing `try/catch` fault-tolerance degrades cleanly on future drift, so no source change was needed; the version stays excluded until the 0.4.0 line stabilises.

### Verified

- Semver matrix now asserts `0.2.0-rc.1`, `0.2.3-alpha.4`, `0.2.9-rc.1`, `0.3.0-alpha.1`, `0.3.0-rc.1` … `0.3.0-rc.5`, `0.3.0`, `0.3.9` pass and `0.1.9`, `0.4.0-alpha.1`, `0.4.0-0`, `0.4.0`, `1.0.0` fail.
- `npm test` passes 27 / 27 cases, including the updated DSH compatibility matrix.

## [0.8.26] - 2026-12-19

### Added — Engineering workflow, diagnostics and live preview

- `doctor` command: aggregates Node runtime (>= 18), `dist/build-info.json` stamp, installed `@bytechain.cn/colamd` contract compatibility, Puppeteer Chromium availability, built-in theme font coverage and `~/.colamd-themes/config.json` validity; supports `--json` and returns a non-zero exit code when a critical check fails.
- `preview <input.md>` command: starts a loopback live preview server (`-p/--port`, `--host`, `-t/--theme`) that renders through the ColaMD renderer, lets you switch themes from the toolbar and reloads the iframe when the Markdown file changes.
- `export-docx <input.md>` and `export-pptx <input.md>` CLI commands, plus MCP tools `export_docx` and `export_pptx`, reusing the shared OOXML writers (`dsh-export` / `dsh-office`) with local image embedding, table cells and alt-text fallbacks.
- Automated test suite: `npm test` runs 23 `node:test` cases covering compat anchors/version comparison, contract and security validators, slides-markdown directives, HTML sanitization, SSRF guards and CLI JSON contracts.
- Consistency and release guards: `scripts/validate-all-themes.js` (single-process 60-theme contract check + dist stamp), `scripts/check-consistency.js` (versions, tag guard, MCP tools/handlers/README, contract anchor, skill mirrors), `scripts/check-pack.js` (`npm pack` artifact contents) and `scripts/release-notes.mjs`.
- GitHub Actions release workflow triggered by `v*` tags: version/tag check → build → test → theme/consistency/package checks → `npm publish --provenance` → GitHub Release generated from `RELEASENOTE.md`.

### Changed

- CI now runs on `develop` pushes, pull requests and `v*` tags; theme validation runs in one Node process instead of spawning 60 `tsx` processes, and the slides contract check uses `tests/fixtures/demo.slides.md` (the previous `themes-preview/demo-slides.md` path did not exist).
- Theme CSS security policy: `validateThemeCss` now adds `CSS-07` (no `@import`), `CSS-08` (no `javascript:` / `vbscript:` / `file:` / `data:text/html` URLs, `expression()`, `behavior`, `-moz-binding`) and `CSS-09` (no remote `http(s)` URLs outside `@font-face`). Enforced for `validate`, custom theme resolution and DSH theme import; existing Google Fonts `@font-face` declarations and all 60 shipped themes remain accepted.
- MCP tool documentation in `README.md` updated from 14 to 18 tools (adds `export_docx` / `export_pptx`) with matching command tables in both READMEs.

### Fixed

- `compareColamdVersions(a, b)` returned `NaN` when both versions were equal (`Infinity - Infinity`); it now returns `0` for equal versions.

### Verified

- `npm run build:all` passes; `npm test` passes 23 / 23 cases.
- 60 / 60 themes pass the 2.8.5 contract with zero MUST / MUST_NOT violations; consistency and package integrity checks pass.
- Smoke-tested `export-docx` / `export-pptx` outputs, `doctor --json`, and the `preview` server (`/`, `/api/state`, `/view`).

## [0.8.25] - 2026-12-19

### Changed — ColaMD 2.8.5 compatibility

- `@bytechain.cn/colamd` bumped to `^2.8.5`; `src/compat.ts` now accepts contract 2.8.5 (`SUPPORTED_CONTRACT = "2.8.5"`, `SUPPORTED_CONTRACTS` adds `2.8.5`). The contract surface is unchanged from 2.8.4 — same 27 live / 18 dead variables, 78 editor hooks and 31 slide tokens — so no theme needed a CSS rewrite.
- Upstream 2.8.5 changed no slide stylesheet: `src/templates/slides.css` stays byte-identical with upstream 2.8.5 (the repo still strips the file's first-line BOM).
- The 2.8.5 editor changes (incremental paragraph layout, quote / list editing, table caret and bidi selection, first-paint theme boot) do not rename or remove selectors themes consume. Paragraph gaps inside quotes (`.cm-md-block-space`) now also carry `.cm-md-blockquote`, so the existing `.cm-md-blockquote` rule in `src/templates/template.css` and the themes continues the quote rail across quote gaps.
- CLI help, MCP / DSH tool descriptions, contract messages and current wiki / skill docs now say 2.8.5; historical 2.8.3 / 2.8.4 change records are left untouched.

### Verified

- `npm run build` passes with `@bytechain.cn/colamd@2.8.5` installed.
- All 60 themes validate against the 2.8.5 contract with no MUST / MUST_NOT violations; the compat line reports contract 2.8.5 as exact.

## [0.8.24] - 2026-12-15

### Changed — dsh peer window 0.2.0-rc → `>=0.2.0 <0.4.0-0`

- `@deepseek-ai/dsh-skill` now accepts the whole 0.2.0-rc → 0.4.0 window. Prerelease lines stay enumerated (`^0.2.0-rc` … `^0.2.9-rc`, plus `^0.3.0-alpha`, which covers the 0.3.0 alpha, rc and stable releases) because semver only admits a prerelease version when a comparator with the same `major.minor.patch` tuple carries a prerelease tag; `>=0.2.0 <0.4.0-0` then admits every stable release from 0.2.0 up to (excluding) the 0.4.0 line. `0.1.x` and `0.4.0+` remain out of scope.
- `README.md`, `README_CN.md` and both wiki pages describe the new window and why the prerelease comparator list cannot be collapsed into a single `<0.4.0-0` bound.

### Verified

- Semver matrix: `0.2.0-rc.1` … `0.2.9-rc`, `0.3.0-alpha.1`, `0.3.0-rc.1/2`, `0.3.0` and `0.3.5` pass; `0.1.7-alpha.2`, `0.1.7-rc.2`, `0.1.9`, `0.3.5-rc.1`, `0.4.0-rc.1` and `0.4.0` fail (the 0.2.x alpha lines remain unsupported by design).

## [0.8.23] - 2026-12-15

### Changed — ColaMD 2.8.4 compatibility

- `@bytechain.cn/colamd` bumped to `^2.8.4`; `src/compat.ts` now accepts contract 2.8.4. The contract itself is unchanged (same 27 live / 18 dead variables, 78 hooks and 31 slide tokens as 2.8.3), so no theme needed a variable-level rewrite.
- `src/templates/slides.css` re-synced byte-for-byte with upstream 2.8.4: `section` is flex-centered again in the presenting view, and the printing pass zeroes the page-start safety padding only for cover / section / closing.
- DSH slide preview (`src/dsh-preview.ts`) follows the 2.8.4 paper model: every printed page is vertically centered like the presenting view (previously only cover / closing were), matching the platform spacer.
- Removed the 2.8.3-era fixed-pixel centering compensations from six themes. They were written when the export spacer only covered cover / closing; under 2.8.4 the spacer covers every page, so the extra offsets stacked on top of it and pushed content below the optical centre: `cartesian` (section `margin-top: 300px`), `dashi-theme01-replica` (section 360px / chapter 380px / statement 300px paddings), `dashi-theme03-replica` (section / chapter / statement 160px paddings), `pink-script` (section 300px margin), `soft-editorial` (print-only section 190px margin) and `grove` (quote page-start `--slide-page-top-pad: 300px`). `dashi-theme03`'s native upper-third section anchor is documented as no longer expressible on the centered paper. The 2.8.4 app renderer supplies the per-page spacer; this package's CLI/headless export still uses colamd's `dist/lib` entry whose bundled renderer carries the 2.8.3 rule (spacer only for cover / closing, no section page-start print padding reset), so `src/renderer.ts` now installs a print-time compatibility layer that resets the section page-start padding and adds the same per-page spacer before the PDF pass, clearing it on retry and exit. Presenting still only flex-centers container-level pages, so presenting and print geometry is not universally identical.
- `docs/slide-theme-replication.md` §6-10, §6-16 and §6-18 updated: the export spacer now centers **every** page, so fixed-pixel export offsets are forbidden, and page-start `::before` is documented as reserved for the platform spacer (decorations must live on another line or pseudo-element).
- CLI help, MCP / DSH tool descriptions, contract messages and current wiki / skill docs now say 2.8.4; historical 2.8.3 change records are left untouched.

### Fixed — theme layer

- `mat`: document-level heading margins (`h1 1.6em`, `h2 1.5em`) leaked into slide page titles because title lines also carry `.cm-md-atxheading*`. The top margin resolves against the title's own font size (≈396 px on the 8.86em cover title), so cover / section / closing content sat far below the paper block the platform centers. The slide page-title rule now pins `margin-top: 0`; the cover block moved from a ~200 px downward offset (half of the leaked 396 px margin inside the centered block) back to a symmetric position.
- `dashi-theme03-replica`: removed five `--slide-*` declarations the platform never consumes (`--slide-lead-color`, `--slide-kicker-weight`, `--slide-kicker-color`, `--slide-listmark-color`, `--slide-listmark-font`). Their values are already expressed directly in the layout rules, and the dead tokens only produced SLIDE-01 warnings.
- `academic-style`: the document heading rhythm is written with padding (`h1 1.2em/0.8em`, `h2 0.9em/0.45em`) and leaked onto slide page titles the same way. A new slide-only section pins the page-title padding to 0 in both scopes; the cover gap went from ~155 px of asymmetry to under 60 px without touching the document look.
- `pink-script`: the export-side giant quote mark moved from the quote page's `page-start::before` (reserved for the platform spacer) to the quoting line's `blockquote::before`; the presenting rule stays on `page-start::before`. Quote pages now center correctly in CLI export while keeping the mark in the left column.

### Verified

- All 60 themes validate against the 2.8.4 contract with no MUST / MUST_NOT violations.
- 16:9 export smoke tests (21-page deck, `cartesian` and `dashi-theme03-replica`) return 1440×810 pt sheets with `issues: []`.
- 6-page CLI export probes across the six modified themes show every page centered on the paper, and the pink-script quote page was checked visually after moving the mark; the print-time compatibility styles are cleared from the DOM after export.

## [0.8.22] - 2026-12-09

### Changed — README badges

- Added the dsh.so risk badge to `README.md` and `README_CN.md`: the badge image (`https://cdn.dsh.so/badge/colamd-themes.svg`) links to the artifact page with a `?ref=badge` attribution parameter and surfaces automated security-scan and install-detection status.
- Documented in both READMEs that dsh.so is an independent community project with no affiliation or endorsement relationship with DeepSeek AI, and that the badge is maintained by dsh.so.

## [0.8.21] - 2026-12-09

### Changed — package discovery and repository metadata

- Refreshed the npm description and keywords for discovery: `dsh-market`, `deepseek`, `markdown-theme`, `css-theme`, `markdown-to-pptx`, `slides`, `presentation`, `ppt`, `pdf-export`.
- `homepage` now points to <https://colamd-themes.traesite.cn/>; added `author`, `engines` (`node >=18`) and `publishConfig.access: public`.
- Added the MIT `LICENSE` file to the repository so GitHub recognises the license declared by npm.

## [0.8.20] - 2026-12-09

> Version numbering note: 0.8.17 – 0.8.19 were internal version increments that were never released separately and have no standalone entries; all code changes in between are folded into this entry.

### Fixed — DSH slides rendering parity with the ColaMD app

- Fullscreen presentation adopts the app's presenting model: pages are fluid full-window scroll containers (no 1920×1080 paper, no page zoom), and the base font size is derived from the actual screen resolution with the app's own `layout()` formula — `round(clamp(24 × min(w/1440, h/900), 20, 44))` — so every window size shows the same proportions as the app. The present path sanitizes theme CSS down to fonts, colors and layout details: slide size tokens and the fixed 28 px base no longer enter the fullscreen surface, and the upstream size ladder (cover 6.8em, page title 4.2em) applies instead — matching the app's contract behaviour where document-scoped theme rules never reach the presenting DOM.
- Present pages nest exactly like the app (`page → .cm-scroller → .cm-content`): the scroller is the flex scroll container with `safe center` vertical centering and `.cm-content` is full-bleed via the upstream `width: 100% !important` rules. Table layout pages now stretch across the whole type area instead of collapsing to fit-content, and every page passes a full-bleed / base-size / centering sweep.
- Table layout rendering is aligned with the app on the real `<table>` DOM: header row uses `--table-header-bg` with bold left-aligned text, zebra rows, no borders. The browser's default centered `<th>`, the upstream 2 px `--pele-accent` underline and the title font stack are explicitly reset, and theme document-style table rules (mono uppercase headers, pink hairlines) no longer enter the fullscreen path.
- Mermaid diagrams keep their theme colors in DSH: the HTML sanitizer allows `style` attributes inside `<svg>` subtrees, so pele's root-level CSS custom property mapping (`--_bg: var(--pele-bg, …)`) survives sanitization and node fill / stroke / text resolve from the theme's `--pele-*` overrides in both the standalone present document and the shadow-DOM preview. Document-level `<style>` tags are still dropped, so the CSS-injection surface is unchanged.
- DSH sidebar preview hoists theme `@font-face` declarations to the host document before rendering into the shadow root (deduplicated by content), so web fonts load in the preview exactly as in the fullscreen and export paths — no more fallback-font line wrapping in the sidebar.
- Stage-level background selectors for full-bleed layouts (cover / matrix / quote / steps / closing) are rewritten to `[data-active]` and excluded from flow mode, so a single full-bleed page no longer tints the whole stage while scrolling and active-page backgrounds follow the current page in presenting mode.

### Security — CSS injection and SSRF hardening

- **Shared SSRF guard** (`src/net-guard.ts`, new): `isPrivateAddress()` handles IPv4 dotted, `::ffff:`-mapped (dotted and hex-tail forms, e.g. `::ffff:7f00:1`), loopback, `fc00::/7`, `fe80::/10` and multicast; `isPrivateHost()` resolves DNS and checks every returned address.
- **Per-hop redirect validation** (`src/extractors/url-extractor.ts`): `from-url` follows redirects manually (≤3 hops) and re-checks every target through the guard, so a public URL can no longer bounce axios past the private-address check into link-local endpoints.
- **Remote asset fetching** (`src/dsh-assets.ts`): `fetchRemote()` applies protocol + private-address checks with manual redirects, and streams the response with a cumulative byte-cap abort instead of buffering the whole body.
- **Image sniffing** (`src/dsh-assets.ts`): `dataUrlFor` only inlines files whose magic bytes are a real image (PNG / JPEG / GIF / WEBP / BMP / AVIF / ICO / SVG), closing an arbitrary-file-read chain through preview data URLs.
- **CSS injection** (`src/color-utils.ts`, `src/generator.ts`): `sanitizeCssString` strips newlines, `<>{};@\`, block comments and `url(` / `expression(` / `javascript:`; `seedTypography.*` font fields are sanitized alongside `typography.*`; generated header comments pass through `commentSafe()` (newline stripping + `*/` closure escape).
- **Generator contract gate** (`src/generator.ts`): `generateCss` throws `ThemeContractError` on MUST-level contract violations instead of silently writing the file; extraction commands accept `--force` to override deliberately.

### Fixed — blocking defects and diagnosability

- Deck markdown with a YAML frontmatter no longer fails validation with a bogus SLIDES-01, and `exportDeckChunks` locates the deck block past the frontmatter so chrome and pagination stay intact.
- `validate` on a seed with non-hex colors (e.g. `rgb(17,17,17)`) reports a CSS-06 issue instead of crashing; legal `rgba()` seeds still pass.
- Extraction commands emit a machine-readable failure (`ok: false`, exit 1) when they cannot fetch or parse the source — previously pipes and the MCP server saw silence and exit code 0.
- `normalizeColor` returns `""` for named colors / `hsl()` / modern `rgb()` syntaxes instead of leaking the raw value into hex parsing and crashing extraction.
- `to-slides` / `ppt` page counting uses the real deck-page counter instead of counting `---` separators.
- `check-pdf -d <missing deck>` reports `deck-not-found` (exit 1) instead of a raw stack, and the `ppt` spinner task is stopped on failure paths.

### Fixed — export correctness and resources

- KaTeX font stripping only removes `data:` `@font-face` blocks whose family is `KaTeX_*` — theme fonts that merely mention the string are kept.
- Renderer `init()` closes the headless browser and local HTTP server on a failed startup instead of leaking both and returning a dead instance.
- Export HTML template replacements assert a match (no more silently missing sections); PDF page setup closes its page on failure; slides print-layout re-entry is verified rather than assumed.
- Custom CSS handed to `applyTheme` is escaped against `</style>` closure injection.
- `check-pdf` child process: UTF-8-safe stdout decoding, a 60 s watchdog, and stdin EPIPE tolerance — no more hangs or garbled JSON on multi-byte chunk boundaries.
- Missing inputs raise `CLIError(FILE_NOT_FOUND)`; export commands refuse to overwrite the source file when the output path resolves to the input (use `-o`).
- `export-pdf` on a document carrying deck directives no longer runs the deck page-count check against a document paper size and points to `export-slides` instead.
- Unknown themes raise the semantic `THEME_ERROR` (exit 2); unexpected fallback failures map to exit code 99 consistently.

### Changed — config, client and MCP hygiene

- `~/.colamd-themes/config.json` writes are file-locked (2 s deadline), normalized on read, and reject `__proto__` / `constructor` / `prototype` keys (prototype pollution); theme lookup uses own-property checks.
- `colamd-allow:` waivers are parsed from the file-header comment region only — waiver text quoted in a body comment no longer silences rules.
- Platform root resolution falls back to `createRequire().resolve()`, so pnpm / nested installs are found; unparseable platform versions compare as older instead of satisfying the minimum.
- DSH client: stale catalog responses are dropped by a generation counter; the file-picker dialog settles through a focus fallback on engines without a `cancel` event; import failures reset the button state; preview presentation is forced per tab; card delete stops keyboard propagation; plugin `apply` cleanup closes overlays, timers, observers and stale state.
- MCP server: child output capped at 1 MB with a truncation marker, a 10-minute timeout kills wedged exports, a literal NUL byte inside a character class is gone, and the server reports its real package version.
- Gallery / social-preview scripts count themes dynamically instead of hardcoding counts.

> Full per-change detail with audit notes: `docs/code-review-remediation.md`.

## [0.8.16] - 2026-12-08

### Added — import third-party themes from the DSH theme picker

- **Custom theme directory** (`src/dsh-theme-catalog.ts`): the catalog now scans `themes/custom/` next to `themes/` and `themes/core/`, tagging those entries `group: "custom"`; `themeFilePath(entry, catalogDir)` resolves them relative to `themes/`. Custom themes sort ahead of `local` / `core`, and a manual file drop shadows a same-named bundled theme.
- **Host routes** (`src/dsh-plugin.ts`): `POST /theme-import` (alias `/themes/import`) takes `{ name?, css }` (1 MB cap), rejects unparseable CSS / a missing `:root` (400) and name clashes with bundled themes (409), writes `<id>.css` into the package's `themes/custom/` and returns contract drift as `warnings` instead of blocking. `POST /theme-remove` (alias `/themes/remove`) deletes an imported theme only (`400 not-imported` otherwise) and reports the fallback selection.
- **Client picker** (`client/client.js`): an **Import theme** button in the panel footer opens the OS file dialog through a temporary `<input type="file">` and imports each picked `.css` in turn; the "Imported" group filter and card badge surface imported themes (default thumbnail), and the `×` on a card removes one after confirmation. The panel renders its own notice line — the imported title on success, the per-file reason on failure — and its footer switches to Importing… while files are in flight. A successful import becomes the current selection, so the grid, sidebar preview, fullscreen and exports switch to it immediately.

## [0.8.15] - 2026-12-06

### Changed — ColaMD 2.8.3 sync

- **Contract anchor 2.8.3** (`src/compat.ts`): `SUPPORTED_CONTRACT` now reads `2.8.3`; `SUPPORTED_CONTRACTS` accepts `2.8.0`–`2.8.3` (identical 27-live / 18-dead variable set), so a theme authored on 2.8.0 stays `status: "exact"` on every later patch. Dependency bumped to `@bytechain.cn/colamd@^2.8.3`; CLI/validator labels, skill docs, and README follow.
- **Four new slide layouts** (upstream 2.8.3): `chapter` (`#` divider, centered while presenting), `statement` (`##` claim), `stat` (single hero figure), `table` (full-page table). `src/templates/slides.css` now mirrors upstream 2.8.3 exactly — the table layout targets the inline editor `BlockWrapper` DOM (`.cm-md-table-widget` / `.cm-md-table-row` / `.cm-md-table-cell`), with `:has(.cm-md-slide-table)` for the paper flow and `#editor[data-slide-layout="table"]` for presenting.
- **DSH preview table styling** (`src/dsh-preview.ts`): the sidebar preview renders real `<table>` cells, so a `[data-slide-layout="table"]` supplement colours `th` / `td` / zebra rows to match the app.
- **`themes/dashi-theme01-replica.css`**: §8.4 table selectors now cover all three DOMs (presenting layout attribute, paper `:has()`, preview combined class) instead of the previous descendant form which never matched.
- Layout inference and SLIDES-07 contracts already covered the four layouts; docs (`SKILL.md` + its seven host mirrors, README / README_CN, `docs/slide-theme-replication.md`) now state fifteen built-in layouts.

## [0.8.14] - 2026-12-05

### Added — inline HTML in the DSH preview and PDF export

- **Inline HTML whitelist** (`src/dsh-preview.ts`): `renderInline` restores a whitelist of escaped inline tags — `img`, `br`, `sub`, `sup`, `code`, `kbd`, `b`, `i`, `strong`, `em`, `s`, `del`, `u`, `small`, `mark`, `span`, `a` — with per-tag attribute allowlists (`img`: `src` / `alt` / `title` / `width` / `height`; `a`: `href` / `title`). README hero and gallery tables (`<img …><br><sub><code>…`) now render as images instead of literal tags in the sidebar preview and the printed PDF. `style`, `on*` handlers and `javascript:` / `vbscript:` / `data:text/html` URLs are dropped; tags inside inline code and fenced code stay escaped.

### Added — images embed in Word (.docx) and PowerPoint (.pptx) exports

- **Shared image loader** (`src/dsh-assets.ts`): `loadImageAsset()` resolves `data:`, `http(s)`, `file:` and local relative sources against the document base, allows `../` (matching the ColaMD app), strips `<…>` wrappers and `?query#fragment` from local paths, and reads PNG / JPEG / GIF dimensions from their headers. Remote downloads use a ColaMD user agent, a 15 s timeout and a 24 MB cap; unsupported formats (SVG, …) return `undefined`.
- **Word**: `buildDocx` now writes `word/media/imageN.ext`, image relationships, `Default` content types and `wp:inline` drawings. Standalone images are centred and scaled to the page box; **table-cell images** scale to the divided column width minus cell padding.
- **PowerPoint**: `buildPptx` now writes `ppt/media/imageN.ext`, per-slide image relationships and `p:pic` shapes. Image-only pages fill the body area; mixed pages keep the image in the upper two-thirds with captions and code below; table-cell images are laid out as slide images.
- **Conversion** (`src/dsh-export.ts`): `toDocBlocks()` / `toPptxSlides()` are async and load images from Markdown image paragraphs, bare `<img>` HTML blocks and table cells; failed loads fall back to `[alt]` / `[image]`.

### Changed — documentation

- README / README_CN document inline HTML rendering, the `../` / `<…>` / query-string image resolution rules and Word / PowerPoint image embedding.

## [0.8.13] - 2026-12-05

### Fixed — DSH slide preview/export aligned with the ColaMD-extend reference

- **Paper model** (`src/dsh-preview.ts`): the paged preview and PDF export now pin the eight viewport-derived `--slide-*` tokens to the 1920×1080 design space (115.2 / 24 / 34.56 / 30 / 25.92 / 777.6 / 712.8 / 13.824 px) and take the base type size from the theme's `--editor-font-size` (16px in pink-script-dark) instead of forcing `--slide-body-size`. Fullscreen presenting uses the same type scale, so the theme's 28px override no longer makes the presenting view one step larger than the paper.
- **Print scope**: printing no longer carries the `presenting` class, so presenting-only rules (cover subtitle casing, flex centering) stay out of the paper. Cover/closing are centered on paper with a flex column; section and ordinary pages stay top-aligned.
- **Upstream DOM semantics**: a hidden `cm-md-slide-directive` row now carries `cm-md-page-start`, restoring the `directive + blockquote::before` quote mark and the per-page `steps` counter reset. Undeclared pages emit `cm-md-page-default` instead of the non-existent `cm-md-slide-default`, and the injected `>` quotemark is gone.
- **No title clamping, no re-pagination**: the length-based title `capScale` was removed, and slide pages map 1:1 to `---`; an overflowing page is scaled with a whole-content `zoom` (also in `printPdf`, `src/dsh-export.ts`) rather than a font-size loop or extra continuation pages.
- **No renderer chrome**: the slide renderer no longer emits a header or footer. Deck-level `logo / brand / title / meta` remain parsed metadata only, and fullscreen no longer shows the injected brand bar or page-number footer.

### Fixed — pink-script-dark quote voice uses the serif family

- The quote mark, blockquote and attribution in `themes/pink-script-dark.css` now use `--slide-serif` (DM Serif Display + serif CJK) instead of `--slide-title-font`, matching the theme's own token note (DM Serif Display is reserved for the quote voice) and the reference deck's curly quote mark.

### Fixed — local relative images resolve from the resource address in the DSH preview

- **Document base comes from the resource snapshot** (`client/client.js`): the sidebar document slot only receives `resourceAddress` (a `dsh-resource://file/…` address), never `absolutePath`. The old `documentBase()` fell through to the address and `/render` turned `./images/x.png` into an unloadable `dsh-resource://` URL. `documentBaseFromResource()` now calls `useResource(resourceAddress)` and forwards the real `absolutePath` (falling back to `documentBase()` when the snapshot has none), matching how the host's own markdown body resolves images.
- **`dsh-resource://` file addresses resolve server-side** (`src/dsh-assets.ts`): `fileAddressPath()` decodes `dsh-resource://file/absolute/…` — and `dsh-resource://file/session/<session>/<absolute path>`, which is how a sidebar tab addresses a file outside the workspace — into a filesystem path, so `localBaseDir()` can inline local images even when the client sends the raw address. Session-scoped *relative* paths still need the workspace root and are left untouched rather than rewritten into a broken URL.

### Added — star prompt

- **Star link in the preview toolbar** (`client/client.js`): a gold ★ sits at the right end of the `colamd-themes-preview` sidebar toolbar and opens the repository in a new tab. Localised (zh / en) via the new `starHint` string and labelled for assistive tech. The client bundle is shipped as-is (`dsh.client` in `package.json`, no build step), so this takes effect on the next plugin load.
- **`list` prints the star prompt too** (`src/cli.ts`, `src/utils/output.ts`): `emit()` only covers commands that return a `CommandResult`, so `list` — which writes its listing straight to `console.log` — was the one browse command with no prompt. `printStarHint()` is now exported and called after the listing, behind the same gates.
- **One-line star prompt in CLI output and `--help`** (`src/utils/output.ts`, `src/cli.ts`): a successful command now prints one dim `★ Star it: https://github.com/byteuser1977/ColaMD-themes` line after its summary, and `colamd-themes --help` ends with the same line. It is suppressed by `COLAMD_NO_STAR=1`, by `--json`, and whenever stdout is not a TTY — piped and agent consumers still get exactly one summary line, so the documented output contract holds.

### Changed — documentation

- README_CN's first screen was rebuilt to match README — four badges (stars / npm version / npm downloads / license), the one-line pitch, the four-image hero, the nav row and 快速开始 — and it now carries the 69-theme gallery. `scripts/sync-gallery-readme.mjs` became target-driven (`--file`, `TARGETS` table) so both READMEs sync from one fragment; its refresh path no longer writes bare LF into an otherwise-CRLF file.
- README / README_CN now link the project's official website (<https://colamd-themes.traesite.cn/>) right after the intro paragraph.
- README / README_CN now carry a language switch (English | 中文) at the top of both files.

## [0.8.12] - 2026-12-04

### Fixed — local images resolve against the document in the DSH preview

- **Relative image paths** (`src/dsh-assets.ts`, wired into `/render`, `/present` and `/export` in `src/dsh-plugin.ts`): `<img src="assets/…">` is resolved against the open document's address (`props.absolutePath` / `props.resourceAddress`, forwarded by `client/client.js`) and inlined as a data URL. Preview, fullscreen and PDF export now show local photos and whiteboard shots instead of a broken image in the shadow DOM.
- Absolute paths, `file://` sources and `http(s)` document bases are supported; remote image URLs are left untouched. Local files are limited to 24 MiB and cached in-process by size + mtime.
- **Slide `figure` layout** (`src/dsh-preview.ts`): image-only paragraphs — including an image used as the page lead — now carry the `cm-md-image` line class, so `figure` pages size the photo as the 70% centered block instead of its natural thumbnail size.

## [0.8.11] - 2026-12-01

### Fixed — DSH sidebar slide titles restore the theme's declared title font

- `adaptSlidesCss` in `src/dsh-preview.ts` no longer rewrites theme `--slide-title-font` declarations to the document font chain. The 0.8.10 rewrite (which resolved slide titles through `var(--font-heading, var(--font-body, …))`) made sidebar slide titles lose each theme's display voice; the theme's declared `--slide-title-font` is now preserved as-is, consistent with CLI export and the ColaMD app's presenting view.

### Changed — pink-script-dark fonts aligned with the broadside conventions

- **Title voice is broadside-style**: Latin titles use Barlow 700 (webfont mirrored at 400/500/700/800/900, latin subset), CJK titles fall through LXGW WenKai → KaiTi → Noto Serif SC → Songti chain. KaiTi is written explicitly into `--slide-title-font` because the DSH sidebar is a shadow DOM where `@font-face local()` alias families do not resolve — KaiTi is the closest locally-installed equivalent of LXGW WenKai, so sidebar / export / presenting all hit the same face.
- **Bilingual font split via alias families** (broadside's `local()` + `unicode-range` pattern), renamed to fit the theme: `PinkScript Latin` (Inter → Barlow → Helvetica → Arial), `PinkScript Mono` (JetBrains Mono → Cascadia Mono → Consolas), `PinkScript Serif CJK` (Noto Serif SC → Songti SC → SimSun), `PinkScript Title CJK` (LXGW WenKai → KaiTi → CJK serif chain). Alias families are skipped automatically when no local font matches.
- **7 IBM Plex Mono webfont mirrors removed** — the theme's mono voice is JetBrains Mono; the Plex mirror was a broadside leftover. Quote serif stacks (editor + export blockquote) are consolidated into `--slide-serif`. `@font-face` blocks went from 19 to 12, and four overlapping comment blocks were merged into one.

## [0.8.10] - 2026-11-30

### Added — mermaid diagrams and inline SVG render in the DSH preview

- **Block-level HTML passthrough** (`parseBlocksLines` in `src/dsh-preview.ts`): lines starting with `<` now form a raw `html` block (consumed until the next blank line) and are emitted unescaped — inline SVG figures and HTML containers render instead of showing escaped source. Both document mode and slide mode (painted as a full-row `cm-md-html-widget`) support it, and `startsBlock()` closes paragraphs before an HTML block.
- **Mermaid pre-rendering via Pele** (`preRenderMermaidBlocks`, wired into the `/render` document + slides routes and the `/present` route in `src/dsh-plugin.ts`): ` ```mermaid ` fences are rendered to SVG with `pele/lazy` — the same diagram engine the ColaMD app uses (new `pele` dependency, zero transitive deps). Lazy-loaded, so documents without mermaid pay no startup cost; results are cached per source (LRU, 64 entries) across the document / slides / present paths. Failed renders keep the original fence (source shown, no text swallowed). Scanning uses the same full-run fence rules as the parser, so a ` ```mermaid ` sample inside a ```` ```markdown ```` nested fence is display syntax, not a diagram, and is left untouched.
- **PDF export pre-renders mermaid too** (`exportHandler` in `src/dsh-plugin.ts`): the `pdf` branch now runs `preRenderMermaidBlocks` before `exportDocument`, so exported PDFs carry the same diagram SVG as the preview instead of the fence source. `docx` / `pptx` deliberately keep the raw fence — their block models don't render block-level HTML, so converting would put the SVG markup into the body text.

### Changed — slide titles follow the document font in the DSH preview

- `adaptSlidesCss` now rewrites **every** `--slide-title-font` declaration (upstream presets and theme `:root` blocks alike) to `var(--font-heading, var(--font-body, var(--slide-serif)))`, so slide titles resolve through the same font chain as document titles. The 0.8.8 `slideTitleCjkFallback` injection (which kept Latin on the theme's display face while CJK fell to the body font) is removed along with its helpers. Theme CSS files are untouched — CLI export and ColaMD app presenting keep each theme's own title font; this only unifies the DSH preview surface, which previously mixed a display serif (e.g. DM Serif Display in pink-script themes) with the body font on CJK.

## [0.8.9] - 2026-11-29

### Fixed — heap out of memory when opening Markdown with nested fences

- **Root cause: infinite loop** (`parseBlocksLines` in `src/dsh-preview.ts`). A four-backtick fence line (```` ```markdown ```` — the common "fence displaying fence syntax" pattern, e.g. `academic-demo.md`) does not match the old fence regex ```` /^\s*(```|~~~)\s*([\w+#.-]*)\s*$/ ```` and falls through to the paragraph branch. `startsBlock()` returns true for any line starting with ``` so the paragraph loop exits immediately without advancing `index` — the outer loop then pushes empty paragraphs forever, exhausting the host heap within seconds (observed as `JavaScript heap out of memory` crash of the DSH host when previewing such a document)
- **Fence markers now match the full run of repeated characters**: the regex becomes ```` /^\s*(`{3,}|~{3,})\s*([\w+#.-]*)\s*$/ ```` and the close scan uses the captured marker, so an inner ```mermaid fence no longer terminates a ````markdown block early — nested fences parse as a single code block
- **Paragraph branch always makes progress**: rewritten as a do-while so any line not claimed by another branch is consumed as a one-line paragraph; parsing now terminates on any input
- **Verified**: `academic-demo.md` (24KB, nested fences + inline SVG + math) completes all five preview render paths (fragment / preview / present-document / slides-fragment / present-slides) in ≤18ms; regression coverage for nested fences, plain fences and unclosed fences
- **`themes/pink-script.css` / `pink-script-dark.css` reverted to the pre-`9292add` title font stacks** (`"DM Serif Display", "Noto Serif SC", …`): slide titles return to the themes' intended CJK serif for CLI export and app presenting; note the DSH preview layer still injects `var(--font-body)` into serif-ending title stacks (to be addressed in a follow-up release)

## [0.8.8] - 2026-11-29

### Fixed — Chinese in slide titles now truly follows the body font

- **Fallback position fixed** (`slideTitleCjkFallback` in `src/dsh-preview.ts`): 0.8.7 inserted `var(--font-body)` before the trailing `serif`, so with Noto Serif SC / Songti SC installed Chinese still hit a CJK serif; the font stack is now parsed at the top-level commas and the variable is inserted **before the first CJK serif family**, so Chinese titles follow the document body font (Noto Sans SC / PingFang / Microsoft YaHei) while Latin keeps the theme's display face; themes that put a CJK serif first in the stack are left untouched
- **`themes/pink-script-dark.css` / `pink-script.css`**: `--slide-title-font` moved to the same position, keeping the app's presenting view and CLI export in sync
- **Verified**: CDP `CSS.getPlatformFontsForNode` confirms both themes render Chinese titles in Noto Sans SC and Latin titles in DM Serif Display

### Changed — documentation and version numbers synced

- README / README_CN, `docs/slide-theme-replication.md`, `themes/README.md`, the skill spec source and every agent copy, and FS-09 in `theme-paradigm.md` are unified on "insert before the first CJK serif family"
- `mcp-server/package.json`, `mcp-server/package-lock.json`, `docs/promo.md` and `docs/tech-docs.slides.md` are unified at `0.8.8`

## [0.8.7] - 2026-11-29

### Added — DSH runtime asset guards

- **Build-time verification** (`scripts/check-dist-assets.js`, run at the end of `npm run build`): a missing or empty `dist/dsh-plugin.js`, `dist/dsh-preview.js` or `dist/templates/slides.css` exits with code 1; `prepack` goes through the same chain, so a package missing `slides.css` is never published again
- **Read failures are no longer silent** (`src/dsh-preview.ts`): `loadUpstreamSlidesCss()` prints the full path of the missing file plus the `npm run build` hint, and slides keep rendering with the fallback styles

### Fixed — slide title CJK font fallback

- **DSH rendering layer**: when `--slide-title-font` ends with `serif`, `var(--font-body, sans-serif)` is inserted before `serif` (`slideTitleCjkFallback`); on Windows without Noto Serif SC / Songti SC, titles no longer fall back to SimSun — Chinese matches the document body font while Latin keeps the theme's display face
- **Page-title fallback rule** (`DECK_CSS`): `.ct-stage .cm-md-page-title { font-family: var(--slide-title-font, var(--font-body, sans-serif)); }` — even when `slides.css` is missing or the token is unset, page titles no longer drop to the browser's default SimSun
- **`themes/pink-script-dark.css`**: `var(--font-body)` added before `serif` in `--slide-title-font`, aligning the reference implementation with the DSH fallback policy

### Changed — DSH fixes and version number sync

- Slide PDF printing drops the ineffective `width` / `height` options; the sheet is decided by `@page 1920×1080` + `preferCSSPageSize`
- The `/preview` cache key now includes `width`; the client gained the missing `presentFallback` strings, and export fallback filenames use `targetMode`
- Theme catalog `inflight` dedupe is scoped per directory, so concurrent scans of different directories no longer cross-contaminate
- `mcp-server/package.json` and `mcp-server/package-lock.json` are unified at `0.8.7`; the version note in `docs/tech-docs.slides.md` is synced

## [0.8.6] - 2026-11-28

### Changed — comments stripped only on export (PDF / Word)

- **Previews keep comments; only export strips them**: the on-screen document preview and present window keep showing `<!-- … -->` (consistent with the ColaMD-extend editor — comment content stays visible); `parseBlocks()` gains a `{ stripComments }` option, A4 PDF goes through `PreviewOptions.stripComments` and Word through `parseBlocks(markdown, { stripComments: true })`. Handling of slide directive lines and comments inside code blocks is unchanged
- **`renderMarkdown()` forwards the option**: a second parameter `options: ParseOptions` is added, so the export chain (`renderThemePreviewDocument` → `renderMarkdown`) no longer relies on internal defaults

### Fixed — export menu and built-in theme grouping

- **Export menu follows the DSH theme**: `.ct-doc-bar` and `.ct-export-menu` are brought into the `--dsw-alias-*` variable scope, menu items use `color: inherit` with hover fills from `currentColor`; under dark themes the export menu and chips no longer show a hard-coded light surface
- **Theme catalog passes through `group`**: `/catalog` entries now carry the `group` field, so built-in theme categories are visible in the client, consistent with the theme picker panel

## [0.8.5] - 2026-11-28

### Changed — 33 template themes refined against the 2.8.0 slide contract

- **Presenter/export selector isomorphism**: the line-role class and the layout class must land on the same `div`; the presenting side now uniformly writes the compound form `.cm-md-slide-x.cm-md-role`, and the export side adds `#editor .cm-content` id weight (`docs/slide-theme-replication.md` §6-8, §6-21). The previous descendant form never matched on the presenting side at all, and on the export side it lost to the 1.6.1 page-title declaration, so page titles had long been stuck at default sizes such as 81px
- **Deck-wide background swaps became whole-sheet canvases**: a `body.slides-printing:has(...)` chain rule over a single-DOM deck is "one hit paints the whole deck" — with a single page of that layout in the deck, every page got painted the same background. Replaced with row-level backgrounds plus a 1920×1080 `page-start::after` canvas (§6-16, §6-17): retro-zine's all-ink-black deck, daisy-days' all-peach deck, creative-mode's all-green deck and editorial-forest's per-line green/pink bars are all eliminated this way
- **`pink-script` gained SECTION 1.6 from scratch**: 318 → 1068 lines in 16 blocks (1.6.0 dual-scope 28px base, the eleven layouts cover / section / agenda / kpi / timeline / steps / matrix / two-col / figure / quote / closing, chrome and foot); measured cover title 301.6px, agenda 236.9px
- **List-mark ink inheritance**: the platform writes the color on an inner token span, so when a theme colored only `.cm-md-listmark`, numbers vanished on dark or colored pages (signal bone-white on bone-white 1.16, stencil-tablet pure black on pure black 1.06, editorial-forest green pages 1.77). All 33 themes now carry one `color: inherit` closing rule covering both the `.cm-md-listmark` and `.cm-md-li-bullet` families
- Per theme, fixed dead `[data-slide-layout]` selectors on the print side, `~ *` ink leaks, dead `th` / `td` selectors (real cells are `.cm-md-table-cell`), and `cm-md-listmark` mixed with `cm-md-li-bullet`; in `editorial-tri-tone` a `.cm-md-page-*/` inside a section-header comment closed the comment early and swallowed the entire 1.6.0 28px base — fixed as well
- `themes/broadside.css` and `themes/pink-script-dark.css` are the reference implementations and stay untouched

### Fixed — slide PDF export page count mismatched the deck page count

- **Single pass first, chunking as fallback** (`src/renderer.ts`): export the whole deck in one pass first; only when the print-layout DOM page count still lags the deck does it fall back to chunking (`SLIDES_FALLBACK_CHUNK_PAGES = 6`; 8 pages measurably already overflowed into 7 sheets)
- **Chunk slicing corrected** (`src/slides-markdown.ts`): a `---` belongs to the page it ends; the old implementation sliced the separator into the chunk tail, adding one empty page per chunk. Trailing blank lines and separators are now stripped from chunk tails, and page 0's `<!-- deck -->` comment block is re-emitted at the head of later chunks — a comment is not a page, so the count is unchanged while the merged deck keeps its brand line and footer
- Result: all 33 template themes export 12 sheets / 12 pages (`stencil-tablet`, `soft-editorial`, `editorial-forest` take the chunked path because CM6's render window trims the tail, 38–43s; the rest 4–7s)

## [0.8.4] - 2026-11-28

### Added — render Markdown files in place with a theme (DSH document preview)

- **Document preview renderer** (`DocumentBody` in `client/client.js`): registers a renderer with id `@bytechain.cn/colamd-themes/document` on `documentPreviews` (extensions `md` / `markdown` / `mdx`, `priority: "extension"`, `loading: "text-pages"`), so opening a Markdown file in DSH's right-side document preview offers "ColaMD Theme" in the renderer dropdown; the body mounts into a shadow root, theme CSS and body are both confined to the shadow tree, and exporting HTML or opening another browser is no longer needed
- **Host render route** (`src/dsh-plugin.ts`): `POST /api/bytechain/colamd-themes/render` takes `{ markdown, theme? }` (4 MiB cap) and returns `{ ok, theme, title, tone, css, html }`; an absent or invalid `theme` falls back to the current selection; same-origin POST only (403 `untrusted-origin`), other methods 405
- **Fragment rendering** (`renderThemeFragment` in `src/dsh-preview.ts`): rewrites the theme stylesheet's `:root` into `:host`, flattens the standalone-document base styles into `${FRAGMENT_CSS}` (the `html` rule dropped, `body` becomes `:host`), and adds `:host { display: block }` plus `.ct-doc-mount { min-height: 100% }`
- Narrow-column readability: fragment rendering switches `p` / `li` / quoted paragraphs to left alignment — the themes' justified text pulls large inter-glyph gaps at the 400–600px widths of a sidebar
- **Title-bar theme picking** (`DocumentThemeSwitch` in `client/client.js`): a theme chip (palette icon + current theme name) appears in the document preview title bar, to the right of the renderer dropdown; opening it shows the **same panel** as the composer chip — search box, `All / Light / Dark / Warm / Cool` category groups, sample cards. Picking a card writes back the same selection and collapses the panel (no extra sidebar-preview tab is opened, since we are already in the document tab), and the body re-renders immediately. It is registered on `sidebar.right.tab.document.action` (keyed by renderer id), so it only appears while "ColaMD Theme" is selected; the panel opens downwards and clamps to the viewport
- Opening a Markdown file renders with the theme currently selected in the UI (`DocumentBody` sends the store's selection with the `/render` request; a selection change re-renders immediately)

### Added — ColaMD built-in themes

- **Built-in themes get their own category**: the 12 themes bundled with ColaMD-extend (bear / dark / dracula / elegant / gruvbox / light / midnight / nord / notion / sepia / solarized-dark / writer) are collected into `themes/core/colamd-*.css`, bringing the catalog to 69 entries (57 local + 12 built-in). `ThemeEntry` gains `group` (local / core) and `file` (path relative to `themes/`, built-ins under the `core/` subdirectory); the host reads stylesheets via `entry.file` instead of assembling `${id}.css`.
- **A "Built-in" category in the picker**: the composer chip and the document title bar share one panel; the category row now has six entries — `All / Light / Dark / Warm / Cool / Built-in` — and built-in theme cards carry a Built-in badge in their lower-right corner; the search terms gained `colamd 内置 builtin core`, so queries for the built-in group (including "builtin") match.
- **Rendering fallback for built-in themes**: they only carry `:root` color variables (`--bg-color`, `--text-color`, `--border-color`, …) with no `--seed-*`, no `.colamd-document` and no `--slide-*`, so both document preview and slides fall back to the BASE_CSS / `slides.css` default typography; the page-background chain is patched to `var(--page-bg, var(--bg-color, var(--seed-surface, …)))`.

### Added — slides (PPT) mode and export

- **Slide mode** (`splitDeck` / `paginateDeck` / `renderSlidesFragment` in `src/dsh-preview.ts`): the document preview title bar gains a `Document / Slides` chip. In slides mode, Markdown is first split into pages by `<!-- slide -->` comments, `---` rules or `#`/`##` headings, then continuation pages are added automatically by content weight (lists per item, tables per row with the header repeated, code per line); titles carry over and continuations do not repeat them. The layout is a 16:9 container query (`container-type: inline-size` + `cqw`) and every size comes from the theme's `--slide-*` tokens (37 of the 58 themes ship slide tokens), with a top accent hairline + brand top-left + `1 / N` top-right; `--slide-fit` is stepped down by an inline script on overflow (1 → 0.42, up to 30 passes)
- **Export (slides PDF / PPTX / A4 document PDF / Word)** (`POST /api/bytechain/colamd-themes/export`, `src/dsh-export.ts`): the title-bar Export chip offers options per current mode — slides mode gives "Slides PDF (16:9)" and "Slides PPT (.pptx)", with one page per sheet on the 1920×1080 design space (PDF 1440×810pt); document mode gives "Document PDF (A4)" and "Word document (.docx)". The PPTX is written by a zero-dependency OOXML builder: each page is still explicit text boxes (kicker, accent title, body and bullets, optional code frame), so text and layout stay editable, but it is **best-effort only** — PowerPoint's fixed text boxes do not scale with the container width the way a browser does, so `--slide-*` tokens and details such as columns and hairlines will not reproduce 1:1; use the slides PDF when you need "exactly what the page shows". `format=pptx` is accepted only with `mode=slides`; document mode still returns 400 `bad-format`. The filename comes from the Markdown's first heading and is returned via `content-disposition`'s `filename*=UTF-8''`
- **Zero-dependency OOXML generation** (`src/dsh-zip.ts` + `src/dsh-office.ts`): a hand-written STORE zip (CRC32, UTF-8 filename flag, fixed timestamps for reproducibility) plus `buildDocx` / `buildPptx`, with no pptx/docx library introduced; on the Word side, styles cover Normal/Heading1-4/Quote/Code/ListParagraph plus two-level numbering and repeating table headers; on the PPT side, 32pt bold accent titles, 18pt body, `a:buChar •` bullets, 12pt monospace code on a dark fill, and `a:latin/a:ea/a:cs` written on every run so CJK does not fall back to a Latin face
- `src/dsh-preview.ts` is refactored into a block-level AST (`parseBlocks` / `MdBlock` / `blockPlainText` / `plainInline`), shared by the HTML renderer and the Office exporters; HTML output before and after the refactor is byte-identical for 4 real documents (demo, CHANGELOG, README, README_CN)
- PDFs are printed by the host's own puppeteer (`printPdf`, `printBackground` + `preferCSSPageSize` + zero margins); slide printing zeroes the document wrapper's margin/padding first — otherwise the first page gets pushed down and a 14-page deck lays out as 16 pages

### Fixed — slides now render with upstream ColaMD-extend's own stylesheet

- **Shared `slides.css`**: upstream has no second slide HTML — it tags editor lines (`div.cm-line`) with `cm-md-page-N` / `cm-md-slide-<layout>` / `cm-md-page-title` class names and lets `themes/slides.css` do the typesetting. That stylesheet is now shipped in the build (`src/templates/slides.css` → `dist/templates/slides.css`), and rendering only remaps selectors: `body.presenting` → `.ct-stage.presenting`, `body.slides-printing` → `.ct-stage.printing`, `#editor` → `.cm-page` (one 1920×1080 paper box per page). The type ladder, chrome, footer and all eleven layouts are verbatim identical to upstream; the second `.ct-slide` stylesheet is no longer maintained
- **Paper and token values pinned**: upstream `PAPER` resolutions are adopted (`--slide-body-size 25.92px`, `--slide-page-pad-x 115.2px`, `--slide-chrome-pad-y 34.56px`, `--slide-foot-pad-y 25.92px`, `--slide-img-max-h 777.6px`, …), avoiding the `vw/vh` drift during zooming and printing; `.cm-content`'s vertical padding yields to the chrome and footer, so titles are no longer covered by the brand line
- **Page-header directives are actually parsed**: multi-line blocks starting with `<!-- slide: <layout>` (with `kicker:` / `label:` / `chapter:` fields), single-line `<!-- slide-kicker: … -->`, and deck-level `<!-- deck-brand: … -->` / `<!-- deck-meta: … -->` all enter parsing; unknown directives are swallowed whole. Previously these HTML comments were treated as body paragraphs, and a line like `<!-- slide: agenda label: Roadmap -->` leaked onto the screen verbatim
- **The theme's own slide rules apply too**: per-layout colors inside themes are also written under `body.presenting` / `#editor` scopes (e.g. pink-script-dark's magenta cover title, glow, big agenda numbers), so theme CSS goes through the same selector mapping as `slides.css`; the order becomes "the base `slides.css` first, theme overrides after", matching upstream's load order, and the theme's `--slide-page-top-pad` / `--slide-kicker-size` are no longer crushed by defaults
- **Units resolve against the paper**: `vw` / `vh` in the stylesheet are uniformly replaced with `cqw` / `cqh`, with each page's 1920×1080 paper box as the size container — at any window width, 66% zoom or a 1440×810pt print, type sizes and whitespace equal upstream's values at 1920×1080 and no longer drift with the viewport
- **Non-fullscreen pages flow as a scroll view**: slides in a tab are a scrolling view where all pages are laid out at 1920×1080, scaled proportionally as a whole and stacked vertically (with shadow gaps between pages), while fullscreen is the one-page-at-a-time deck; all three states share the same paper and the same type scale, differing only in scaling: slides in a tab become a scrolling browse of "all pages stacked vertically, one white card per page" (reusing the presenting rules, scaled as a whole by the container), and clicking "Fullscreen" enters the one-page-at-a-time deck mode (`←/→` to page, `F` fullscreen)
- **Presenting and export agree**: presenting shows one page per screen (`data-active` + `--deck-scale`, "show only the current page"), and the slides PDF uses the same DOM with `@page { size: 1920px 1080px }` plus per-page `break-after` — a 10-page deck measurably printed as 10 pages at 1440×810pt with no blank pages; `paginateDeck` continuations do not repeat the title or the lead

### Fixed — export aligned with the on-page look

- **Document mode hides comments**: `parseBlocks()` strips HTML comments first (including multi-line and inline fragments; comments inside code blocks are kept verbatim), so directive lines such as `<!-- slide: cover label: Technical Documentation Summary -->` no longer appear as `&lt;!-- … --&gt;` literals in document rendering and the A4 PDF — matching the ColaMD-extend editor's "comments are invisible" behavior

- **Platform dependency upgraded to `@bytechain.cn/colamd@2.8.2`**: `devDependencies` raised from `^2.8.0` to `^2.8.2`; `SUPPORTED_CONTRACTS` gains `2.8.2` (sharing 2.8.0's `contract.json`, 27 live / 18 dead variables unchanged), so `getColamdCompat()` returns to `status: "exact"` and no longer prints contract-drift warnings. 2.8.2's `dist/lib/colamd-renderer.js` (3.59 MB) and `themes/contract.json` remain at the original paths; `renderMarkdown` was verified rendering a 1.57 MB document normally.

- **Slide title fonts follow the document**: slides.css's default --slide-title-font becomes var(--font-heading, var(--font-body, var(--slide-serif))); themes that declare --slide-title-font explicitly still take precedence; verified on themes that do not declare the token (elegant / academic-paper etc.): slide title fonts now match document titles exactly

- **Slides PDF matches the page**: the print state carries both the `presenting` and `printing` classes (per-layout type sizes themes write only under the `presenting` scope apply too); when page content exceeds the sheet, one `transform: scale()` is computed from `content height / sheet height` (not `zoom` — it changes the query size of a `container-type: size` paper, compressing type sizes repeatedly), and the same logic is reused in the presenting script, so the tab, fullscreen and PDF all agree on type sizes and layout
- **Long titles stepped down by length**: cover / section / closing / agenda titles count CJK as 2 and the rest as 1 and drop one type-size tier by that length bracket, so long titles no longer burst the sheet (effective on screen and in export alike)

- **Switch to print media and re-measure before printing**: `printPdf` now runs `emulateMediaType('print')` → waits for `document.fonts.ready` → calls `window.__colamdFitSlides()` → then `page.pdf()`. Scale values measured on screen do not hold in the paginated environment; previously they were carried onto the paper
- **The cover layout no longer swallows a whole section**: only "a title plus one subtitle line" (≤1 block and weight <260) uses the cover layout; everything else falls back to the ordinary layout. cover/section vertical centering switches to `margin-top: auto`, so over-tall content overflows upwards without clipping the title
- **A4 print styles** (`DOCUMENT_PRINT_CSS`): `@page { size: A4; margin: 0 }` + `.colamd-document` cloning `15mm 14mm` padding per page (`box-decoration-break: clone`), so continuation pages no longer hug the paper edge; `html/body/.colamd-document` backgrounds all take `--page-bg` (falling back to `--seed-surface` when absent), so dark themes print a full black page instead of white paper edges; tables/code blocks `break-inside: avoid`, headings `break-after: avoid`
- **Block weight counts fixed overhead**: `blockWeight` adds a fixed 24–30 term per block, so pages of dense short blocks get split by `paginateDeck` instead of shrinking to 0.4× and still overflowing
- **Italic parsing next to CJK**: the boundaries of inline `*italic*` only accepted ASCII whitespace/punctuation, so a pattern like `**bold**、*italic*、` leaked the asterisks verbatim into the body text and export files; boundaries now also accept CJK characters and full-width punctuation (affects document preview, slides, A4 PDF, Word)
- **Fullscreen becomes an in-page overlay**: `window.open` is rejected by `setWindowOpenHandler` in the DSH shell, and a new window cannot inherit this window's session (observed as no reaction on click, a blocked-popup notice, or a blank page). "Fullscreen" now lays a `position: fixed` overlay inside this window, loading the host's `/present` page in a same-origin iframe and calling `requestFullscreen()`: no popup-policy dependence, no new-window session dependence, `Esc` to exit; the presentation script inside the iframe checks `window.self === window.top` and no longer grabs fullscreen for itself when embedded in the overlay

### Added — fullscreen presentation window

- **A real popup window** (the title-bar "Fullscreen" chip + the same-named button on the preview tab): the Electron shell's `secureWindow` only allows `window.open()` toward `http://127.0.0.1|localhost`, and empty URLs are `deny`-ed returning `null`, so the `document.write` route was a dead end. The host now delivers a one-shot page instead: `POST /api/bytechain/colamd-themes/present` renders and stores the page in an in-process `Map` keyed by a UUID token (10-minute TTL, 24 slots max, expired entries pruned before each write) and returns `{ ok, url }`; `GET /present?token=…` serves that page (expired or unknown tokens get a 404 explainer page), and `GET /present?theme=…&mode=…` renders a sample deck for the current theme on the fly, for the theme preview tab
- **The present layer itself** (`renderPresentDocument` + `PRESENT_STYLE`/`PRESENT_SCRIPT` in `src/dsh-preview.ts`): slides mode shows one page per screen (`.ct-slide` hidden by default, shown only with `[data-active]`), paging with `←/→`/`PageUp`/`PageDown`/space/`Enter`, jumping to first/last with `Home`/`End`, `F` toggling `requestFullscreen`, half-screen click paging; document mode gets a centered 920px max-width column with scrolling preserved. A bottom HUD shows `1 / N ←/→ page · F fullscreen`, fading out after 2.2 s and reappearing on mouse movement. Hidden pages cannot be measured, so each page runs its own `--slide-fit` pass after being activated (README_CN's 60 pages measured 0 overflows)
- Also fixed a **slide color bug** along the way: `renderSlidesFragment` rewrites `:root` into `:host` for shadow DOM, but `renderSlidesDocument` (slides preview page, slides PDF, fullscreen present) is a standalone document where `:host` is an invalid selector — the whole theme token block was inert and only the fallback colors in `SLIDES_CSS` survived (coincidentally close to elegant's vermilion, which is why it went unnoticed). Standalone documents now fold `:host` back to `:root`, so slides of dark themes such as `linear-dark` finally use their own tokens (measured `--seed-accent` changing from `#b0401f` to `#6e79dd`)

### Changed

- `package.json`: `dsh.client.inject` gained `@deepseek-ai/dsh-client-ui-sidebar-documentpreview`; version bumped to `0.8.4`
- The client `INJECT` gained `documentPreviews`; when the service is missing it only warns `[colamd-themes] documentPreviews unavailable — Markdown keeps the builtin renderer`, with the rest of the UI unaffected

## [0.8.3] - 2026-11-28

### Added — DSH theme picker and sidebar preview

- **Client bundle** ([`client/client.js`](client/client.js), hand-written, no build step, depending only on `react` from the platform module table): registers a **Theme** chip on the left of the composer tool row (`conversation.input.left`, `order: 12`); opening it shows a card grid of theme samples — the thumbnail background, accent bar and body/code lines are all painted from the theme's own seed tokens, so depth and color temperature are distinguishable without waiting for a preview; the panel carries a search box and `All / Light / Dark / Warm / Cool` groups, closes correctly on Esc / outside click / window resize, and is positioned from the chip's live rect and clamped inside the viewport
- **Sidebar preview tab** (`sidebarRightTabs` tab `colamd-themes-preview`, body registered on `sidebar.right.pane.tab`): an iframe carries the host-generated standalone document; the toolbar supports ‹ › theme stepping, a narrow (520px) / wide toggle and reload, and the iframe force-refreshes through a `v=` timestamp when the selection changes. **Pick a card to preview**: selecting a card writes back the selection and automatically opens the tab (expanding the sidebar first when collapsed); the footer's "Preview in sidebar" button and the sidebar guide entry remain as manual entries
- **Theme catalog** ([`src/dsh-theme-catalog.ts`](src/dsh-theme-catalog.ts)): parses the banner comments of `themes/*.css` (`ColaMD 主题：…` / `ColaMD Theme: …` / `风格：…`) into title, subtitle and description, and derives light/dark (relative luminance) and color temperature (HSL saturation/hue) from the seed colors of the first `:root` block, producing a 57-entry catalog (`template.css` skipped); 15 s TTL cache + concurrent request dedupe
- **Built-in preview renderer** ([`src/dsh-preview.ts`](src/dsh-preview.ts)): a full Markdown → semantic HTML implementation (headings, tables with alignment, nested lists, task lists, code blocks, blockquotes, inline code/link/strong/em/del/mark), emitting a standalone `<!doctype html>` document with the theme CSS wrapped around `<article class="colamd-document">` — **no `@bytechain.cn/colamd` dependency at runtime**, and theme styling stays fully isolated inside the iframe
- **Host HTTP routes** (`src/dsh-plugin.ts`, mounted on the Harness `webServer` service): `/api/bytechain/colamd-themes/catalog` (catalog + current selection), `…/preview` (standalone preview document, `theme` whitelist validation + 20 s mtime cache + optional `width=320…1600`), `…/selection` (GET reads, POST writes; same-origin writes only, other methods 405)

### Changed — DSH plugin contract

- `src/dsh-plugin.ts` `inject` widened from `["skills"]` to `["skills", "webServer"]`; `apply()` became async and returns the route disposers; when the route service is missing it only warns `[colamd-themes] UI routes unavailable: …`, and the skill provider still registers (AI-side capability is unaffected by the UI)
- `package.json`: new `exports` map (`"."` / `"./client"` / `"./package.json"` / `"./dist/*"` / `"./themes/*"` / `"./skills/*"`), `files` gained `client`, new `dsh.client` declaration (`platform: "web"`, `immediately: true`, inject conversation/sidebar-right/locale), version bumped to `0.8.3`
- The current selection persists to `~/.colamd-themes/dsh-ui.json`, validated against the catalog on load, falling back to `elegant` for unknown ids

### Fixed — client locale string lookup

- `ctx.locale.bind(ns)` returns a string-lookup function, not a dictionary object; reading it as a dictionary made labels such as Theme and Preview display as their dictionary keys (`chip`, `groupDark`…) in place; `pick()` now accepts both the function and dictionary shapes
- **The panel switched to a Popover top layer**: `conversation.input.left` sits inside the composer card, where an ancestor with `transform`/`overflow` clips `position: fixed`; the panel is now `popover="manual"` + `showPopover()` (auto-degrading when unsupported), with `inset: auto; margin: 0` canceling the UA default positioning
- **`box-sizing: border-box`**: the panel's `width` was content-box only, so adding the 24px padding and 2px border pushed it past the viewport clamp
- **Panel colors follow DSH design tokens**: it previously used `Canvas`/`CanvasText` system colors, which drift from the app theme inside DSH; now it consumes `--dsw-alias-bg-overlay` / `-bg-layer-1` / `-bg-layer-2` / `-border-l1` / `-border-l2` / `-brand-primary` / `-label-primary` / `-label-secondary` / `-state-error-primary`, each with a `color-mix` fallback; `.ct-pv` declares the same token set (the sidebar is not inside `.ct-root`) and gained `min-height: 260px` so the iframe cannot collapse

### Docs

- `README.md` / `README_CN.md`: the DSH plugin section gained three items (client entry, preview rendering, selection state), and the directory tree added `client/client.js`, `dsh-theme-catalog.ts`, `dsh-preview.ts`

## [0.8.1] - 2026-11-24

### Fixed — Slide PDF export drops pages on long decks (PDF-03)

- **Chunked deck export**: decks longer than 10 pages are split at page boundaries into ≤10-page chunks (new `exportDeckChunks` in `slides-markdown.ts`), each rendered on a fresh print layout and merged with `pdf-lib` (new runtime dependency, saved with `useObjectStreams: false` so the raw `/MediaBox` scan stays verifiable). Root cause: CM6's height map underestimates paper-layout line heights for pages it never rendered, so the platform's per-page measure trims the DOM tail on long decks and the trimmed pages lose their sheet breaks
- **Full-render guarantee for every pass**: the headless shell now reaches the `EditorView` through CM6's `cmTile` DOM registration (`window.__getView` in the served shell HTML) and pins its private `printing` flag during the slide export, plus a post-enter repair pass that verifies the rendered page count against the deck page count

## [0.8.0] - 2026-11-24

### Changed — Platform Upgrade to ColaMD-extend 2.8.0

- **Dependency bumped to `@bytechain.cn/colamd@^2.8.0`** (devDependency). The 2.8.0 contract (`themes/contract.json`) keeps the exact 27-live / 18-dead variable set of 2.7.13 — only `contractVersion` changed — so all theme CSS carries over unchanged. `SUPPORTED_CONTRACT` / `SUPPORTED_CONTRACTS` / `MIN_RENDERER_VERSION` / `SLIDES_EXPORT_MIN_VERSION` converge on `2.8.0` (`src/compat.ts`); compat-line copy and version hints in `cli.ts` / `export-cli.ts` updated accordingly
- **Slide PDF export realigned with the platform's 2.8.0 refactor** (`src/renderer.ts`): the paper is now a 1920×1080 design space (20×11.25in @96dpi → **1440×810pt** in the PDF, was 1280×720 → 960×540pt), body size pinned at 25.92px — the same scale as the presenting view. The headless viewport is pinned to 1920×1080 so viewport-derived tokens resolve identically on screen and on the sheet. The CLI-side font-size fitting (`fitSlidesToSheet`, scale floor 0.6) is removed: since 2.8.0 the platform scales any overflowing page back onto one sheet by whole-page `zoom` (measured on the paper), which is what keeps PDF-03 page parity
- **`SLIDE_TOKENS` inventory synced with 2.8.0 slides.css** (`src/slides.ts`): added `--slide-body-size`, `--slide-chrome-pad-y`, `--slide-chrome-logo-h`, `--slide-foot-pad-y`, `--slide-img-max-h`, `--slide-figure-max-h`; removed the dead `--slide-page-top-pad-print` (no longer emitted by `buildFullSlideTokens` either). Note: the 8 viewport-derived tokens are pinned to fixed px on `body.slides-printing` by the platform, so theme overrides of those tokens only apply in the presenting view

### Changed — Themes Cleanup for the 2.8.0 Paper

- **Removed the obsolete "export paper calibration" blocks** (`body.slides-printing` shrink/density rules computed for the old 1280×720@24px paper, e.g. the §1.7 blocks in `editorial-forest.css` / `pink-script-dark.css`) from the reference-template themes: under the 2.8.0 paper they would double-shrink the sheet. Necessary `body.slides-printing` mirrors (background bleed layers, per-line text colors, chrome/foot styling) are kept untouched
- **Removed the dead `--slide-page-top-pad-print` declaration** from all 37 themes carrying it; stale §1.6/§1.7 cross-reference comments updated. All `themes/*.css` pass `validate` (contract 2.8.0, slide layout + PPT export supported)

### Changed — Docs Sync

- **SKILL.md regenerated to the 7 host copies** (`.claude` / `.dsh` / `.opencode` / `.openclaw` / `.hermes` / `.trae/rules` / `.trae/skills`) via `node skills/build-skills.js`; frontmatter descriptions in `build-skills.sh` moved to the 2.8 anchor. Slide-layout section now documents the 2.8.0 export alignment (1920×1080 design space, whole-page zoom, obsolete calibration warning), PDF-02/PDF-03 wording updated, token inventory note added
- **README.md / README_CN.md**: slide PDF paper size (1440×810pt), platform requirement `^2.8.0`, contract version wording; `docs/slide-theme-replication.md` gains pitfall #15 (do not re-add export calibration blocks; viewport-derived tokens are pinned on paper)

## [0.7.1] - 2026-11-23

### Added — Summary-to-Detail Condensed Slide Workflow

- **New "Summary-to-Detail Condensed Generation (long document → condensed slides)" section in SKILL.md**: Long documents no longer go straight through the `ppt`/`to-slides` structural fast path (block-by-block copy of the source); they now use three phases — (1) Summary: read the source document and produce a global conclusion + narrative arc (Hook/Context/Core/Shift/Takeaway) + chapter and page budget; (2) Detail: write `<name>.plan.md` to disk (page number/layout/chapter kicker/page purpose/condensed effective content/layout rationale + capacity check and cut list) for user review; (3) write `<name>.slides.md` by hand once from the approved plan (deck block + per-page `<!-- slide: -->` directives)
- **Condensing and layout-selection rules**: Discard background setup/transitions/minor examples; keep conclusions/data/evidence/quotes/action items; pick one of the 11 layouts by the shape of the effective content (numbers→kpi, dates→timeline, ordered→agenda/steps…); deduplicate kicker/chapter; avoid 3 consecutive pages with the same layout; when over capacity, cut copy or split pages first instead of shrinking type
- **Invocation rules revised**: Added rule 1a (fixed sequence for condensed decks: `validate` once → at most one fix pass → `export-slides` once) and rule 7 (agent-authored decks bypass `to-slides`/`ppt` to avoid duplicate directive blocks); no back-and-forth — single generation, at most two `validate` runs, stop on failure and patch only the reported lines
- **Trigger wording synced**: Appended plan-first summary-to-detail conversion to the `FRONT_CLAUDE` / `FRONT_TRAE_SKILL` descriptions in `build-skills.sh`, and re-ran `node skills/build-skills.js` to regenerate 7 agent copies and `.trae/rules`. Zero changes to the CLI (`src/*.ts`)

### Added — Theme Validation and CI

- **`validate` supports machine-readable paradigm waivers**: After a file declares `/* colamd-allow: SL-01, CR-04 */`, the corresponding design-identity items no longer fail validation, but are still reported as-is in the `waived` field of `--json` and in `--verbose`. Only the `SL-` / `CR-` / `NT-` design-identity families can be waived; contract/mechanical rules (`CSS-*`, `SLIDE-*`, `SLIDES-*`) reject waivers
- **Waiver declarations added to 31 reference-template themes**: Derived automatically from the paradigm notes already recorded in each file header; `themes/*.css` now passes `validate` 58/58
- **New `.github/workflows/ci.yml`**: `npm ci` (skipping the Chrome download) → build CLI and MCP → validate each `themes/*.css` → validate the sample deck
- **Backfilled `v0.7.0` / `v0.7.1` tags**: Previously tags stopped at `v0.6.2`

### Changed — Repository Hygiene

- **`.tmp-export/` moved out of version control**: Debug scripts removed from the git index and added to `.gitignore`
- **`.trae/` ignore rules made selective**: `rules/` and `skills/` are generated by `build:skills` (previously ignored yet force-tracked, so every generation dirtied the worktree), so they are no longer ignored; local work files such as `documents/` stay ignored
- **`mcp-server` marked `private: true` and aligned to version 0.7.1**: MCP ships with the root package (the root package already exposes the `colamd-themes-mcp` bin), so no separate publish is needed; the earlier 0.3.0 version number was out of sync with the main package

### Changed — DSH Host Compatibility

- **Rebuilt the optional DSH peer range**: `@deepseek-ai/dsh-skill` is now pinned to the 0.2.x line — `^0.2.0-rc || ^0.2.1-rc || ^0.2.2-rc || ^0.2.3-rc || ^0.2.4-rc || ^0.2.5-rc || ^0.2.6-rc || ^0.2.7-rc || ^0.2.8-rc || ^0.2.9-rc`. Semver's prerelease rule requires one comparator per rc patch line, so every future 0.2.x rc release (0.2.0–0.2.9) is covered without further edits; 0.1.x and 0.3+ host lines are intentionally out of scope. The runtime still consumes only the stable `BUNDLED_SKILL_RANK` constant

### Fixed — MCP Publish Usability

- **MCP dependencies hoisted to root `dependencies`**: The root `files` list only includes `mcp-server/dist/index.js`, and that file imports `@modelcontextprotocol/sdk` and `zod`; both were previously declared only in `mcp-server/package.json` (not published with the package), so after an external install `colamd-themes-mcp` failed at startup with `Cannot find module`. Both are now added to the root dependencies
- **Removed the dead `list_mermaid_presets` tool and `mermaidPreset` parameter**: The `mermaid-presets` command and `-m` option were already removed during the 2.7.7 Pele rework, but MCP still forwarded them → calls always errored. The Zod schema, tools list, and dispatch branches are removed in sync; the README tool table is updated and includes the `ppt` / `to_slides` / `export_slides` / `check_pdf` tools added in 0.7.0

### Fixed — Theme Readability

- **`pink-script` link color `#ff66a8` → `#b3155a`**: The original fluorescent pink as body text color had only 2.4:1 against the paper background, making bold text and links nearly unreadable; the darker shade gives 5.8:1 against paper and 5.0:1 against panels, while the fluorescent pink is kept for color blocks and chart emphasis

### Fixed — Documentation Examples

- **Directive syntax example corrected**: The deck block is no longer immediately followed by `---` — that form splits the deck block into page 1 on its own, so the exported PDF has a blank first page (PDF-04) and cover is pushed to page 2 (SLIDES-07); the example now writes the first page directly after the deck block, with an added note.

### Fixed — Stale `dist` in the Published Artifact (old build inside the npm package)

- **`prepack` hook**: `npm run build:all` now runs automatically before `npm pack` / `npm publish`, preventing "new version number + old dist" incidents — the 0.7.0 package measurably lacked the `ppt` command in `cli.js` (11 vs 12 commands), had `slides-markdown.js` at 553 lines (864 lines in a new build), and carried an orphan artifact `dist/mermaid-presets.js` for an already-deleted source file. `prepack` was chosen over `prepare`: the latter triggers on local `npm install`, and in a fresh clone without `mcp-server` dependencies it would fail the install outright
- **Clear dist before build (`clean` wired into `build`)**: Old artifacts no longer accumulate after source files are deleted (the orphan `mermaid-presets.js` came from exactly this); `clean` only clears the root `dist` and does not touch `mcp-server/dist`
- **`dist/build-info.json` version stamp** (new `scripts/stamp-dist.js`, ESM): Writes `name`/`version`/`builtAt` after the build; comparing it with the `package.json` version tells whether an installed dist is stale — mtime is unreliable: file mtimes inside npm tarballs are normalized to 1985-10-26, pnpm reuses store files by content hash, and installed mtimes can show layered historical install dates

## [0.7.0] - 2026-11-22

### Added — One-Command PPT Generation and 16:9 Slide PDF Export

- **`ppt <input.md>` one-command flow**: Source markdown → slide deck markdown (`<input>.slides.md`) → directive/content contract validation → 16:9 PDF (`<input>.slides.pdf`) → PDF-01~05 content checks. Any failing step short-circuits with an actionable reason; `--md-only` produces only the deck, and `-t/-d/--deck-*/--no-adapt` match the step-by-step commands
- **`export-slides <deck.md>`**: Exports an existing deck as a 16:9 PDF using the platform's slide sheet layout (requires `<!-- deck` or `<!-- slide:` directives; non-deck input errors out immediately and suggests `to-slides`/`ppt`)
- **Renderer `exportSlidesPDF()`**: No longer goes through the semantic export DOM; instead it uses the platform's `enterSlidesPrintLayout` / `exitSlidesPrintLayout` to spread the editing surface onto 1280×720 sheets (`preferCSSPageSize` + zero margins + printed background), retaining the `--slide-*` tokens; the headless viewport is pinned to 1280×720 so the 800×600 default cannot wrap the cover title onto three lines or overflow card pages
- **Automatic sheet fitting**: Before export, each page's actual height is measured; if it exceeds a single sheet, the sheet type size is scaled down proportionally (reset iteration 3 times, floor 0.6) so that `PDF-03` (PDF pages = deck pages) passes; content pages are no longer squeezed onto two sheets
- **Layout content contract and auto-adaptation (`slides-markdown.ts`)**: `LAYOUT_CONTRACT` defines the item count/list shape/row titles/numbers/dates/diagram/quote/two-column requirements of the 11 layouts; `markdownToSlides(..., { adapt })` (on by default, `--no-adapt` disables) automatically adds `**row titles**`, downgrades a kpi without numbers / timeline without dates to matrix, splits overlong lists into continuation pages (`label: <title> (cont.)`), splits overlong paragraphs at sentence ends, and gives quote blocks their own page; `splitIntoPages` fixes cover swallowing subsequent h2 subsections
- **New rules SLIDES-07 / SLIDES-08**: Layout content mismatch (SHOULD) and estimated single-page overflow (SHOULD); `validate <deck.md>` reports them
- **Unified CLI invocation contract**: New `src/utils/output.ts` — one-line summary by default, single-line JSON with `--json`, details only with `--verbose`, only failing items on failure, spinner disabled in non-TTY/JSON mode; `to-slides`/`validate`/`export-*`/`check-pdf`/`ppt` all adopt it
- **Platform capability probing**: `compat.ts` adds `slidesExportSupported` (directly checks whether the lib bundle exposes `enterSlidesPrintLayout`/`exitSlidesPrintLayout`) and `SLIDES_EXPORT_MIN_VERSION`; the compat line adds "PPT export: supported/not supported", and older platforms get an upgrade command instead of a crash
- **MCP tools**: New `ppt`, `to_slides`, `export_slides`, `check_pdf`; `--json` is passed through by default and descriptions are tagged one-shot
- **Unified SKILL.md invocation logic**: New Quick tasks table and Invocation rules (one command, no repeated validate, no reading artifacts back, stop on failure), synced to the 7 agent copies and `.trae/rules`

### Changed

- `@bytechain.cn/colamd` now requires ≥ 2.7.13 with the lib exposing the slide export API; document-mode `export-html` / `export-pdf` behavior and A4/Letter/A3 paper sizes are unchanged
- `export-html` / `export-pdf` success output reduced to a single line; only failing items are printed on failure

## [0.6.2] - 2026-11-17

### Added — Export PDF Content Contract Checks (PDF-01…05)

- **Artifact-side contract checks `src/pdf-check.ts`**: The CSS contract governs "what goes into the renderer"; the PDF contract governs "what comes out of the renderer". `export-pdf` now runs content checks automatically after every export and prints a report; the new `check-pdf <file.pdf> [-d <deck.md>]` command can check any existing PDF on its own. Rules: PDF-01 (MUST) the PDF is parseable and has ≥1 page; PDF-02 (MUST) consistent page sizes + slide exports must be 16:9 (1280×720 @96dpi = 960×540pt); PDF-03 (MUST) slide pages = deck pages (the most common failure is content overflow pushing one page onto two sheets); PDF-04 (SHOULD) no blank pages (page text < 5 characters); PDF-05 (SHOULD) the deck title (chrome) appears in the PDF text (compared with whitespace removed, working around spaces inserted by Chromium glyph splitting). MUST violations exit with code 1
- **pdf-parse must run in a clean `node -e` subprocess**: Under tsx/esbuild module transformation, pdf.js v1.10's worker deterministically misreports `bad XRef entry` on perfectly valid PDFs (including real Chromium exports) — the same file parses fine under plain `node`. The buffer goes over stdin and results come back as JSON over stdout; the pdf-parse parse path is resolved by the CLI via `createRequire` and passed to the subprocess through an environment variable
- **Deck introspection helpers**: `slides-markdown.ts` adds the exports `countDeckPages()` (deck pages = page-break count) and `extractDeckChrome()` (parses deck-block logo/brand/title/meta, falling back to the first h1 when there is no block)
- **Contract docs synced**: A new "Export PDF content checks (PDF-01…05)" section in SKILL.md; `build:skills` syncs the 7 agent targets and `.trae/rules`

### Fixed — editorial-forest green-slide readability and export fidelity

- **Unreadable text on export (root cause)**: Many `body.slides-printing` inline color rules lacked `#editor .cm-content` id specificity and were overridden by document rules (such as `.cm-md-strong{ink}`) → ink-colored text on green (1.77:1) was unreadable in the PPT-PDF. All export inline selectors now carry the id specificity (aligned with the pink-script-dark implementation convention)
- **Presentation-side small-text contrast**: Small pink text on green #e89cb1 (4.61:1) replaced with `--forest-pink-bright` #f6c9d6 (≥5.28:1) — cover subtitle/lead, kicker, chrome/foot, KPI tag, timeline item titles, closing list markers, and agenda card 1 text; large-type elements (220px cover title, KPI big numbers) keep the brand pink (3:1 is acceptable for large text)
- **Line-level color consolidation (key fix)**: Upstream writes colors directly on layout line elements (kpi/timeline = `--text-secondary`, closing = `--text-muted`, page-lead = `--text-secondary`), and **colors carried by a line element always beat colors inherited from `.cm-content`** — when only ancestors were colored, the "explanatory small text under the numbers/years" on green stayed dark gray (≈2.7:1). The theme now writes colors back onto the lines (`.cm-md-slide-kpi.cm-md-li` etc., raising specificity with the `#editor .cm-content` id): kpi/timeline notes = 88% cream (6.6:1), closing lines = brightened pink (5.28:1), figure and pink-page leads colored the same way. Measured with Puppeteer computed colors: all 8 text classes on green are ≥ 4.5:1
- **Fidelity of background-swapped pages on export**: Upstream slides-export paints the whole sheet with a single background color taken from body at export time (`!important`), which the old `body.slides-printing:has(...)` swap could not override → green/pink pages lost their background on paper. Changed to painting backgrounds per line (every line carries a `cm-md-slide-<layout>` class), with negative margins of ±77px restoring the sheet margins to achieve full bleed; vertical spacing on green pages changed from margin to padding (margin areas do not paint background, exposing sheet gaps); remaining `~ *` sibling selectors all replaced with direct line-class hits
- **New 1.7 export sheet calibration**: 1280×720 @24px/em conversion — cover/section/closing/quote/title tokens tightened + list type-size calibration (26px base → 0.667em / 30px base → 0.833em / 32px base → 0.89em) + sheet conversion of hardcoded sizes in kpi/figure/quote + line-height compaction of dense blocks (1.62/blank lines collapsed/tables and code compacted) + fixed-value scaling of chrome/foot; the original ×0.88 second shrink block was removed to avoid double shrinking

## [0.6.1] - 2026-11-16

### Added — Local HTML Template Extraction (`from-html`) and Full PPT Layout Tokens

- **New extractor `from-html <file>` (local HTML file)**: Adds `LocalHtmlExtractor`, factoring the parsing core of `UrlExtractor` into a reusable protected `extractFromHtml()`; the `extract` auto-detection chain now also covers local `.html/.htm`. It reads a sibling `template.json` as a metadata overlay — `slug`/`tagline` become the theme name and description, and `typography.display/body/mono` + `serif_cn/sans_cn` produce font stacks with CJK family fallbacks that end in a generic family (SLIDE-03)
- **Color extraction: semantic tokens + luminance/saturation heuristics**: Extracts colors from `:root` custom properties in the template `<style>` — first exact matches against a semantic list (`--bg`/`--text`/`--accent` etc.), then a substring fallback (naming variants such as `--c-bg`/`--fg`/`--ink`); with no semantic naming, it sorts by luminance to pick background/foreground, and takes the most saturated color far from both ends as the accent. `normalizeColor` returns empty for `var()` references (falling back to paradigm defaults), preventing `var(--x)` from reaching downstream `hexToRgb` and throwing
- **Palette sanitizing (sanitizePalette)**: After template colors overwrite paradigm defaults as authoritative values, invalid values and derived colors violating the luminance direction are re-derived by linear interpolation between background and foreground — SL-04 luminance ordering (dark surface < panel < panelAlt), CR-02 secondary text contrast ≥ 4.5:1 (keeping the foreground hue axis, NT-01), NT-02 border visibility
- **Full PPT layout tokens (`buildFullSlideTokens`)**: `--slide-*` expands from 0.6.0's "brand voice" (title font/mono/weight + preset overrides) to 24 tokens fully customized per page type — cover/section/closing type scales come from the template display/body ratio, and page title/KPI/quote/kicker/chrome/page padding are derived from the template's mood tags (mood: bold/quiet/tech) plus density/formality/scheme. Design hints flow through `ThemeStyle.slideDesign` (`SlideDesignHints`: displayRatio/leadRatio/density/formality/scheme/mood); themes without hints automatically degrade to the original buildSlideTokens behavior (fully backward compatible)
- **Automatic PPT preset detection**: When `--ppt` is given without a value, the preset inferred by the extractor from the template display font is trusted (serif font names → serif, monospace → mono, otherwise → sans); only an explicit `--ppt <style>` overrides it. `ThemeStyle.slideDesign` carries the template density/formality/lightness/mood and the `--sz-*` type-scale ratios
- **34 beautiful-html-templates themes** (`themes/*.css`, generated): Batch-extracted from the 34 slide templates in `D:\workspace\git\beautiful-html-templates\templates`, 17 sans (Space Grotesk/Bebas Neue/Barlow family) + 17 serif (Cormorant/Bodoni Moda/Playfair family), all within the ≤ 300 line contract limit; see `themes/README.md` for the directory guide

### Changed

- `UrlExtractor.parseCssRules` / `extractAllStyles` relaxed from private to protected (for subclass reuse); `normalizeColor` recognizes the `var(` prefix and returns an empty string (web sources benefit too)
- `generator.ts` rendering pipeline now uses `buildFullSlideTokens` (output identical to 0.6.0 when slideDesign is absent)

### Verified

- `npx tsc --noEmit` passes; 34 templates batch-extracted with zero failures
- Full `validate`: `:root` root block and selector contract pass, platform compat `@bytechain.cn/colamd 2.7.13 (contract 2.7.13)`, slide layouts: supported
- Sample exports (vellum dark / coral mixed / 8-bit-orbit neon dark) succeed as HTML; seed colors faithfully reproduce the template palettes (vellum: #2a3870 deep blue + #e8d85c warm yellow + #3a7878 gray-blue accents)
- High-saturation templates (8-bit-orbit neon void etc.) keep SL-01/SL-02 saturation paradigm warnings by design (deliberate template mood, not contract errors)

## [0.6.0] - 2026-11-16

### Added — ColaMD 2.7.13 Slide Layout (PPT) Support

- **Theme PPT styling (`--ppt` extract option, off by default)**: `from-url` / `from-docx` / `from-pdf` / `extract` add `--ppt [style]` with optional presets `serif` (upstream magazine-serif default) / `sans` (Notion feel: sans-serif titles, centered cover, restrained kicker) / `mono` (Writer feel: monospace titles). When enabled, a `--slide-*` token block (SECTION 1.5) is appended to `:root` in the generated theme CSS — the brand layer only derives `--slide-title-font` / `--slide-mono` / `--slide-title-weight` (guaranteeing CJK family fallbacks and a generic family ending), while layout type scales follow upstream defaults. Custom theme CSS loads after upstream `slides.css`, so with equal `:root` specificity the later one wins; when disabled, behavior is identical to 0.5.9 (regression passes)
- **Markdown → PPT Markdown (new `to-slides` command)**: `colamd-themes to-slides <input.md> -o <output.md> [--deck-brand/--deck-title/--deck-meta/--deck-logo]`. Uses `@lezer/markdown` (the upstream parser, a new dependency) to paginate by slide semantics (`---`/HorizontalRule goes to the previous page, frontmatter excluded, h1 always breaks, h2 merged intelligently preserving h1+h2 covers and two-col halves), infers all 11 layouts from content structure (cover/section/agenda/kpi/timeline/steps/matrix/two-col/figure/quote/closing), generates the deck block and page header blocks (kicker/chapter advance with chapters), and runs directive contract validation automatically after generation
- **Slide rule validation**: The `validate` command now accepts `.md` files and performs directive contract checks — SLIDES-01 page header block must be at the page start (MUST_NOT), SLIDES-02 layout name syntax (MUST_NOT), SLIDES-03 unknown layout name notice (SHOULD), SLIDES-04/05 page header and deck field key allowlists (MUST_NOT), SLIDES-06 slide-css safe subset: rejects `position: absolute/fixed` / `z-index` / pseudo-protocol URLs, aligned with upstream `scopeSlideCSS` (MUST_NOT)
- **Theme-side slide validation rules**: SLIDE-01 unknown `--slide-*` token notice (SHOULD, aligned with the 2.7.13 slides.css token list); SLIDE-02 slide structure selectors (`.cm-md-page-*` / `.cm-md-slide-*` / `.slide-chrome|foot|ghost`) must be wrapped in `body.presenting` / `body.slides-printing` scopes, since bare rules pollute the editor view (MUST_NOT); SLIDE-03 slide title font stacks must include a CJK family and end with a generic family (SHOULD)
- **Slide token stripping on export**: On the export path, `renderer.ts` strips `--slide-*` declarations from customCSS before handing it to `applyTheme` — the export artifact is a semantic `.colamd-document` (no cm-md-page/slide classes), so tokens are inert in export anyway; without stripping, style collectors on platforms ≤2.7.12 carried the `:root` slide tokens into every exported HTML (~800 B of noise measured). Theme files themselves are unaffected, and in-app presentation still consumes them

### Changed — Platform Anchor Raised to 2.7.13 (Capability Probing) + Theme Audit Fixes

- **Single contract anchor 2.7.13**: The exact check in `getColamdCompat` is now `SUPPORTED_CONTRACTS = ["2.7.13"]` — the 2.7.13 final contract is fully identical to the old anchor (27 live variables / 18 dead variables unchanged), so theme CSS carries over as-is; `SUPPORTED_CONTRACT` and `MIN_RENDERER_VERSION` now point to 2.7.13 as well
- **Slide capability probing**: `ColamdCompat` adds `slidesSupported` — the primary criterion is an installed version ≥ `2.7.13-rc.1` (new `compareColamdVersions` handling the `-rc.N` suffix), with a fallback feature check for colamd.css containing `--slide-page-top-pad` / `.cm-md-slide-` (slide CSS moved to renderer assets in 2.7.13, so the fallback is only meaningful for old rc installs). The compat line now appends "slide layouts: supported/not supported (presentation styling requires ColaMD ≥ 2.7.13-rc.1; PPT tokens will remain inert)"
- **indigo-deck sheet desaturation**: surface/panel/panelAlt were pulled from the deck's original deep indigo (S 56–72%) into the paradigm threshold (#242526 / #2b2f34 / #2e3237, same axis at H210–213°, passing SL-01/SL-02/SL-03 with the dark luminance order unchanged); the indigo motif is carried by accent / highlight / Pele. code-bg / blockquote-bg / highlight-bg are converted in sync on the export and editor sides
- **swiss-lemon-dark code block edge fix**: Removed vertical padding from `.cm-md-codeblock-first` / `.cm-md-codeblock-last` (CSS-03: one div per line contract); vertical spacing of `pre` on the export side is unaffected. All 23 themes `validate` clean
- Dependency added `@lezer/markdown@^1`; devDep `@bytechain.cn/colamd` raised to `^2.7.13`
- The Skill (`skills/colamd-themes/SKILL.md`) and workspace rules (`.trae/rules/colamd-themes.md`, regenerated from the same source by `build:skills`) add slide sections: directive syntax, the 11-layout table, `--slide-*` tokens and presets, to-slides usage, and SLIDE/SLIDES validation rules; frontmatter descriptions of the 7 agent targets updated in sync

### Scope Notes

- HTML/PDF export through the lib `buildExportHTML` remains document-style layout (2.7.13 slide CSS ships only with renderer assets for in-app presentation); presentation layouts are viewed inside the ColaMD app, and compat probing provides actionable hints
- `slide-js` is not generated (scripts are an advanced use case; the skill docs describe the syntax)

### Verified

- `npm run build` (tsc) and `npm run build:skills` (7 agent targets) pass
- `to-slides` sample (9 pages) infers all layouts correctly: cover / section / agenda / kpi / timeline / steps / matrix / quote / closing; `validate deck.md` passes; consistent with upstream `resources/templates/slides.md` authoring
- `--ppt sans` generated theme includes the `--slide-*` block (280 lines ≤ 300 contract limit), `validate` reports the compat line + SLIDE checks pass; without `--ppt` the regression has no block
- `export-html` (Puppeteer + 2.7.13 renderer) with a PPT theme exports successfully: zero slide token leakage, complete contract live variables, artifact 80 KB; HTML/PDF export smoke tests pass on a 2.7.13 install
- All negative cases caught: unknown token (SLIDE-01), bare selectors ×2 (SLIDE-02), non-CJK font stack (SLIDE-03), mid-page directive block (SLIDES-01), bad field keys (SLIDES-04/05), dangerous slide-css (SLIDES-06), unknown layout name (SLIDES-03)
- The `validate` compat line correctly reports "contract 2.7.13, consistent with the theme contract; slide layouts: supported" on a 2.7.13 install
- All 23 themes `validate` clean (after the indigo-deck saturation fix and the swiss-lemon-dark vertical padding fix)
- Version number 0.6.0

---

## [0.5.9] - 2026-11-14

### Documentation
- **ColaMD-extend project intro and desktop downloads**: The Chinese and English READMEs add an introduction to the upstream cross-platform desktop editor and rendering engine, along with usage guides, the official website, and links to download the latest desktop builds
- **vscode-colaview project intro and extension installation**: Added notes on ColaView MD's live Markdown preview, KaTeX/Mermaid rendering, and HTML/PDF/Word export, plus installation and preview-enable guidance
- **Theme usage guide**: Documented how to use generated CSS themes in the ColaMD desktop app (Themes → Import Theme) and in ColaView MD (Import Custom Theme... or the workspace `.themes/` directory)
- This release only updates documentation and ecosystem project guidance; theme contracts, built-in theme CSS, and export behavior are unchanged
- Version bumped to 0.5.9

---

## [0.5.8] - 2026-11-14

### Platform — ColaMD 2.7.12
- **Contract anchor raised 2.7.11 → 2.7.12**: `SUPPORTED_CONTRACT`, CLI/validator text, comments in `generator` / `models` / `validators` / `renderer` / `dsh-plugin`, and the DSH skill description are synced to 2.7.12. The upstream contract has **no breaking changes** — `themes/contract.json` only changes the `contractVersion` string; the 27 live variables, 18 dead variables, `.cm-md-*` hooks, and renderer API surface are all unchanged; the dependency is raised `@bytechain.cn/colamd@^2.7.11` → `^2.7.12`, and the `validate` compat line reports "contract 2.7.12, consistent with the theme contract"
- 2.7.12 upstream changes (none touching the theme contract): Android file opening and single-document experience improvements, todo checkbox backspace behavior fix, theme border color style update, and cross-line incremental update fix for formula/diagram previews

### Added
- **Export artifact token optimization (on by default)**: When AI/LLM agents read exported HTML, the inlined base64 KaTeX math fonts (20 `@font-face` rules in `colamd.css`, 96% of the whole CSS) are dragged into the model context and waste a large number of tokens. `export-html` / `export-pdf` / `export` now post-process by default: when the source markdown contains **no** math (`$$`, `$...$`, `\(..\)`, `\begin{..}`), all `@font-face` blocks are stripped, shrinking a typical export from ~1.5 MB (~400k tokens) to ~57 KB (~15k tokens), with content and all other style rules fully preserved (browsers fall back to system fonts). Documents with math keep the fonts automatically. `--keep-fonts` forces full font embedding at all times
- **Precise math detection**: `markdownHasMath` only recognizes unambiguous math markers; amounts such as `$1.5M` and `$90M` are not mistaken for formulas and do not trigger font retention
- **Batch multi-format render reuse**: `export ... --format html,pdf` now supports comma-separated multi-format output, producing HTML and PDF within **one** renderer/browser lifecycle for the same markdown (previously two CLI launches, each cold-starting Chromium), reducing repeated startup overhead

### Changed
- `renderer.ts`'s `RenderInput` adds `optimize?: boolean` (default `true`); new `optimizeExportHtml` / `stripMathFonts` / `markdownHasMath` helpers

### Verified
- Ordinary paper without formulas: HTML from 1,520,498 B → 79,377 B (−94.8%), with title/abstract/keywords/sections/references all preserved and `@font-face` plus base64 down to zero
- Math document (`$$...$$`): still keeps 20 fonts by default (1.5 MB), consistent with `--keep-fonts`
- Monetary document (`$1.5M`): fonts correctly stripped
- `batch --format html,pdf`: one init produces HTML (88 KB) + PDF (1.1 MB / 6 A4 pages)

---

## [0.5.7] - 2026-11-12

### Fixed
- **DSH component activation failure (mammoth static import)**: `dist/extractors/docx-extractor.js` used to load the DOCX extractor through a static `import mammoth from "mammoth"`, but mammoth was only declared in `devDependencies` and did not enter the DSH profile with the plugin install. When the host imported the package root (`dist/index.js` → `docx-extractor.js`) it threw `ERR_MODULE_NOT_FOUND: Cannot find package 'mammoth'` outright, so the `colamd-themes` component failed to activate. `docx-extractor.ts` now uses a `createRequire` lazy load with two anchors (the package itself → working directory), resolving mammoth only when `from-docx` actually runs, so plugin activation no longer depends on that package
- **0.5.6 artifacts not rebuilt**: The lazy-load fix was committed after the 0.5.6 build and was neither version-bumped nor published, so 0.5.6 on npm still had the old dist with the static import. This release rebuilds dist and publishes as 0.5.7

### Verified
- `import('./dist/index.js')` loads successfully (`name` / `inject` / `apply` all fine); a full dist scan finds no static mammoth import
- Version bumped to 0.5.7

---

## [0.5.6] - 2026-11-11

### Fixed
- **Cross-platform fix for build:skills**: `npm run build:skills` used to call `bash skills/build-skills.sh` directly, but npm scripts run through cmd.exe on Windows, so it failed outright when the host PATH had no `bash` (`'bash' is not recognized`). A cross-platform launcher `skills/build-skills.js` was added that probes bash in order: `where git` to derive `<Git root>\bin\bash.exe` → the registry key `HKLM/HKCU\SOFTWARE\GitForWindows\InstallPath` → common install roots (Program Files / Program Files (x86) / LocalAppData) → fall back to `bash` on PATH; arguments are passed through (`npm run build:skills -- dsh`) and stdio plus exit codes are inherited, with behavior unchanged on non-Windows platforms (plain `bash`). `package.json`'s `build:skills` now runs `node skills/build-skills.js`; the launcher sits within the `files` allowlist `skills/` and ships with the package

### Verified
- On this machine (Windows without bash on PATH), all 7 agent targets and single-target passthrough (`-- dsh`) generate successfully; `npm pack --dry-run` shows a complete bundle (91 files / 133 kB, including `cordis.patch.yml`, `dist/dsh-plugin.js`, `skills/colamd-themes/SKILL.md`)
- Version bumped to 0.5.6

---

## [0.5.5] - 2026-11-07

### Changed
- **Platform upgrade ColaMD 2.7.11**: The `@bytechain.cn/colamd` dependency was raised from `^2.7.8` to `^2.7.11`, and the contract anchor (`SUPPORTED_CONTRACT`), CLI/validator text, and `.trae/rules` workspace rules are synced to 2.7.11. The upstream contract has no breaking changes (27 live variables, `.cm-md-*` hooks, and the renderer API are all unchanged; a `cm-md-li` hook was added); the `validate` compat line reports `2.7.11 (contract 2.7.11, consistent with the theme contract)`
- **Blockquote line background removed**: Starting with 2.7.11, the editor paints the quote background beneath the selection with `::before` + `--blockquote-bg`, so themes that still write `background` on `.cm-md-blockquote` lines cover the background of "code blocks inside quotes". All 16 themes and both templates (`template.css` / `theme-template.hbs`) drop that declaration; the export-side `.colamd-document blockquote` background is retained

### Fixed
- **Blank print output for exported HTML/PDF**: The platform print styles include `body > :not(#editor-region) { display: none !important }` (targeting the app shell), while a standalone export document is an `<article class="colamd-document">` directly under `<body>`, so the measured PDF was only 954 bytes of blank. `renderer.ts` now adds `id="colamd-export-document"` to the document in exported HTML and injects an `@media print` override (HTML and PDF share the same artifact)
- **Wrong Mermaid diagram background on export**: Pele's SVG only declares `--_bg: var(--pele-bg)` but never paints a background itself — in the editor the diagram floats on the code block line (`.cm-md-codeblock` background), but 2.7.11's clean-html export wraps the diagram in a classless `<div>` (the `cm-md-mermaid` class is dropped), so the diagram becomes transparent and floats on the page background. All 16 themes and both templates add `.colamd-document svg.pele { background: var(--pele-bg); border-radius: var(--pele-radius); }` to their `.colamd-document` sections, exactly matching the editor background

### Verified
- 16/16 themes `validate` with zero errors; elegant exports HTML at 1.54 MB (Mermaid SVG ×2, 49 `--pele-*` references working); PDF elegant 6 pages / 903 KB, word-contract 6 pages / 795 KB (954 bytes of blank before the fix)
- Version bumped to 0.5.5

---

## [0.5.4] - 2026-11-05

### Added
- **Trae Skill build target**: `skills/build-skills.sh` adds a `trae-skill` target (also included in `all`) that generates `.trae/skills/colamd-themes/SKILL.md` from the same canonical source — the frontmatter follows Trae project-level skill constraints (`name` matches the directory name, `description` is a single-line unquoted plain scalar without `: ` or angle brackets); the original `trae` target (`.trae/rules/colamd-themes.md` workspace rules) is kept unchanged, and the two complement each other
- Version bumped to 0.5.4

---

## [0.5.3] - 2026-11-02

### Fixed
- **DSH 0.2.1-rc.5 compatibility**: The optional peer `@deepseek-ai/dsh-skill` was widened from `^0.1.5-rc.1` to `^0.1.5-rc.1 || ^0.2.0-rc || ^0.2.1-rc || ^0.3.0-rc || ^0.4.0-rc`. The 0.5.2 peer range could not match the dsh-skill carried by the DSH 0.2.1-rc.5 runtime, and dsh-market validation reported incompatibility (suggesting uninstall and reinstall). semver prerelease rules require enumerating rc comparators per patch line, so new lines (0.3.1-rc.x etc.) need corresponding entries when published; the host entry only consumes the stable `BUNDLED_SKILL_RANK` export, so no code changes are needed
- **Windows path resolution bug**: `renderer.ts` (`findRendererPath`) and `cli.ts` (`findColamdCssPath`) built paths with `new URL(import.meta.url).pathname`, producing `/d:/...` on Windows so that relative module lookup always missed (previously it only worked by luck through the cwd candidates). Both now use `fileURLToPath`
- **build-skills.sh CRLF truncation (0.5.2 regression)**: After the source `SKILL.md` line endings turned into CRLF, `sed /^$/` could not match `\r` blank lines, BODY extraction came out empty, and the 6 generated Agent files were silently truncated to just the frontmatter (~330 bytes) and committed with 0.5.2. The script now strips CR before extracting and exits with an error when BODY is empty; all 6 files have been regenerated and contradictory rendering pipeline descriptions in `SKILL.md` fixed (PDF export does not use `emulateMediaType('screen')`)

### Added
- **Platform compat layer (`src/compat.ts`)**: At runtime it reads the installed `@bytechain.cn/colamd` version and `themes/contract.json`, compares them against the theme's anchored contract (2.7.8-rc.2, 27 live variables), and outputs a contract drift report (`getColamdCompat` / `formatColamdCompat`), fully null-safe and never throwing
- **Renderer API capability probing**: After editor initialization it verifies that the 4 methods used by the export pipeline (`applyTheme` / `setMarkdown` / `ensureAllPluginsRendered` / `buildExportHTML`) exist, and gives a clear error containing the installed version and a fix command when one is missing — future platform API drift no longer blows up mid-render as "undefined is not a function"
- **Contract drift warnings**: On export, a platform `contractVersion` inconsistent with the theme contract only warns instead of aborting (missing live-variable details are printed too); `cthemes validate` adds a "platform compat" report line, so contract drift is discoverable already at validation time
- **DSH host entry fault tolerance**: try/catch inside `apply()` — if the DSH runtime's skills service protocol drifts in the future it degrades to a warning instead of crashing the Profile composition tree load; CLI bins are unaffected
- Version bumped to 0.5.3

### Compatibility Strategy
- The `@bytechain.cn/colamd` dependency stays at `^2.7.8-rc.2`: the caret follows 2.x stable-line upgrades automatically, while pure prerelease lines (such as 2.8.0-rc.x) are not pulled in by default and require an explicit `npm install @bytechain.cn/colamd@<version>`; contract/API drift after an upgrade is diagnosed by the compat layer at `validate` and export time
- `@deepseek-ai/dsh-skill` is an optional peer and only the `BUNDLED_SKILL_RANK` constant is consumed at runtime, so the worst case of a range mismatch is a market notice; plugin functionality is unaffected

### Upgrade
- Uninstall 0.5.2 in dsh-market and reinstall `@bytechain.cn/colamd-themes@0.5.3` (or `dsh plugin --profile <name> add @bytechain.cn/colamd-themes`)

---

## [0.5.2] - 2026-11-01

### Added
- **dsh-market plugin support**: This package now conforms to the DSH plugin bundle contract — `package.json` declares `dsh.bundle.patch` (pointing to the new `cordis.patch.yml`, which inserts the `colamd-themes` Cordis Entry), adds a host entry `src/dsh-plugin.ts` (`name/inject: ["skills"]/apply`, registering the bundled `skills/colamd-themes/SKILL.md` as a bundled skill via `ctx.skills.registerProvider`, with the protocol aligned with the dsh-ppt plugin); `peerDependencies` declares `@deepseek-ai/dsh-skill` (optional; market runtime compatibility checks validate against DSH `^0.1.5-rc.1`, and standalone installs are unaffected); `files` includes `dist/themes/skills/cordis.patch.yml`, and keywords add `dsh-plugin`

### Changed
- Dependency raised `@bytechain.cn/colamd` `^2.7.8-rc.1` → `^2.7.8-rc.2` (published on npm). rc.2 is an upstream Word export and image layout fix (a4f4cc4); the theme contract is unchanged (`themes/contract.json` only updates `contractVersion` to 2.7.8-rc.2, still 27 live variables / 18 dead variables)
- Version bumped to 0.5.2

### Verified
- The real rc.2 export smoke test passes: the title is written via `buildExportHTML({ title })`, `.colamd-document` structure, `:root` contract live variables, zero `--seed-*` leakage, mermaid Pele SVG, and complete KaTeX block formulas

---

## [0.5.1] - 2026-10-25

### Changed
- **Export pipeline switched to the 2.x library renderer**: Upstream ColaMD-extend 2.7.8-rc.1 (69515aa) restored the `dist/lib/colamd-renderer.js` library entry (P0), and `renderer.ts` fully switched to 2.x — `:root` contract CSS is consumed directly, and titles are passed via `buildExportHTML({ title })`
- **Removed the 1.5.x compatibility layer (not backward compatible)**: Deleted the `bridgeLegacyBodyVars()` body variable bridge, renderer version probing, and branch logic; the dependency is pinned from `^1.5.2` to `^2.7.8-rc.1` (`npm install`/`npm ci` are temporarily unavailable before npm publishes 2.7.8-rc.1, and resolve again after publication)
- Contract version references unified to **2.7.8-rc.1** (`validate` output, generator self-checks, validator messages, and comments in each file)

### Verified
- The 2.x real export smoke test passes: `:root` has exactly 27 contract live variables, zero dead variables/`--seed-*` leakage, mermaid Pele SVG (`var(--pele-*)` resolvable offline), and complete KaTeX block formula output (P1 acceptance)

---

## [0.5.0] - 2026-10-25

### Added
- **ColaMD 2.7.7 compatibility verification**: Using the npm-published `@bytechain.cn/colamd@2.7.7` as the baseline, each theme CSS contract item was verified — `.cm-md-*` class hooks show zero drift (49 hooks in the renderer), and all `:root` live variables (14 core + 4 typography + 9 `--pele-*`) are consumed by 2.7.7
- **2.x package guard for the export pipeline**: When `renderer.ts` detects that the installed `@bytechain.cn/colamd` is 2.x (the Electron app distribution, which lacks the `colamd-renderer.js` library entry), it gives clear downgrade guidance instead of the previous generic "Cannot find renderer" error
- **Export theme resolution fix**: Built-in themes (such as `elegant`) now load this repo's 2.7.7 contract CSS (`themes/<name>.css`) first before handing it to the renderer, fixing exported HTML/PDF actually using the old 1.5.x built-in colors; on injection the `:root` variables are mirrored to the `body` scope, bypassing element-level variable declarations of the 1.5.x base CSS (theme files keep the `:root` contract unchanged; the bridge logic only exists in the export pipeline)
- Contract version references in code and docs unified to **2.7.7** (`validate` output, generator self-checks, validator comments)

### Changed
- **Design quality improvements for 10 themes** (0 paradigm check errors):
  - `colly` / `salvator-blog` / `meeting-minutes`: fixed inverted panel hierarchy (`--seed-panel-alt` darkened to 2 contrast levels)
  - `swiss-design`: widened the luminance gap between border and panel-alt to 3 levels
  - `shimo-theme`: panels changed to pure neutral gray, accent saturation raised to `#2a6bf2` (S 83%)
  - `elegant`: brick-red accent saturation 55% → 70% (`#b0401f`), hardcoded colors such as selection updated in sync
  - `guizang`: cream panels changed to neutral warm gray, eliminating the neutral-gray deviation (NT-02)
  - `pixso-design`: accent saturation 56% → 76% (`#4f46e5`), 6 gradient/border rgba values migrated
  - `trae-blue`: accent saturation 70% → 85% (`#2563eb`), panel switched to neutral gray
  - `forest-ink`: accent saturation raised (`#356b44`), text grays changed to green-gray to return to the ink-green main axis
- 4 intentional warnings kept: the low-saturation academic accents of the academic series and the black minimal accents of meeting-minutes

### Removed
- Removed the legacy pre-2.7 structure theme (`body.theme-custom` root block + 58 dead variables, with a mojibake filename rendering "My Theme.css") — that theme is completely ineffective under 2.7.7

### Fixed
- `package-lock.json`'s root manifest dependency was mistakenly labeled `^2.0.0`; restored to `^1.5.2` to match `package.json` (npm 2.7.7 is an app distribution, so CLI export must use the 1.5.x library renderer)

---

## [0.4.0] - 2026-10-23

### Added
- **DeepSeek Harness Agent Support** — new `.dsh/skills/colamd-themes/SKILL.md`, generated via `skills/build-skills.sh dsh`
- Agent skill coverage expanded to 6 (Claude Code, OpenCode, OpenClaw, Hermes, Trae, DeepSeek Harness), with each Agent's command prerequisites and capability tags unified in the frontmatter
- `validateThemeCss()` contract validator: checks the `:root` root block, dead selectors, dead variables, `pt` units, and vertical padding on quotes/code blocks
- `colamd-themes validate` now also outputs CSS contract check results
- Runs a contract self-check automatically after generation
- `DSH_SUPPORT_SUMMARY.md` and `test-dsh-skill.sh` for release verification

### Changed
- **Theme contract upgraded to ColaMD Extend 2.7**: The theme root block changed from `body.theme-custom` to `:root`; the generator template is bumped to v4.0 (`src/templates/theme-template.hbs`)
- **Selector layer rewritten**: All `#write` / `.ProseMirror` / semantic tag rules replaced with `#editor .cm-content .cm-md-*` (CodeMirror 6 hooks); quotes and code blocks only set left/right padding
- **Variable system rewritten**: Added `--text-secondary` / `--highlight-bg` / `--editor-font-size` / `--editor-column-width` / `--pele-*`; removed dead variables such as `--surface-color`, `--heading-color`, `--accent-*`, `--hr-color`, `--code-color`, `--code-block-color`, `--table-border`, `--scrollbar-thumb*`, `--mermaid-*`, `--radius-*`, `--content-width`, `--font-size-root`, `--font-scale-*`, `--line-height-*`, `--font-heading`, `--font-code`
- **Diagram colors**: Mermaid's 20-variable presets changed to Pele's 9 variables, with defaults derived from `--code-block-bg` / `--code-block-text` / `--link-color` via `color-mix()`; the CLI removes the `mermaid-presets` command and the `--mermaid-preset` option
- **Code block text color**: Derived automatically from the code block background contrast (light text on dark backgrounds, body color on light backgrounds), no longer hardcoded
- **Print spec**: Removed the entire `@media print` mirror and variable redeclarations, keeping only `print-color-adjust` fidelity
- `themes/template.css` and `src/templates/theme-paradigm.md` synced to v4.0
- Version unified to **0.4.0**; the README multi-Agent section adds the DeepSeek Harness generation path and frontmatter notes
- Build script aligned with the new data-channel contract

### Removed
- `src/mermaid-presets.ts` (Mermaid preset pipeline)
- `ThemeStyle.mermaidPresetId`
- The mistakenly tracked `.DS_Store` file

---

## [0.3.3] - 2026-08-26

### Added
- **MCP Server**: Full MCP (Model Context Protocol) server in `mcp-server/` directory with 14 tools covering theme extraction, HTML/PDF export, validation, color systems, and theme management. Compatible with Chatbox, Cursor, Claude Desktop, Continue, and all MCP-capable clients.
- **Chinese Theme Name Support**: Fixed non-ASCII (Chinese/CJK) theme names being stripped during extraction. MCP server auto-detects non-ASCII names and constructs full output paths via `-o` flag.
- **Multi-Agent Skill Definitions**: Added AI agent skill files for 5 coding assistants — Claude Code, OpenCode, OpenClaw, Hermes, Trae — auto-generated from `skills/colamd-themes/SKILL.md`.
- New MCP binary entry: `colamd-themes-mcp`
- New scripts: `build:mcp`, `build:all`, `mcp`

### Changed
- Package version bumped from 0.3.2 to 0.3.3
- MCP server versioned independently at 0.2.0

---

## [0.3.2] - 2026-05-29

### Added
- **CSS Pitfall Quick Reference**: Comprehensive 6-topic guide for theme authoring in AI agent skills, covering screen/print sync, body text indent, indent exclusion, list indentation, Mermaid CJK text overflow, and Mermaid classDef inheritance rules
- New theme: **Trae Blue** — modern blue-themed design for technical documentation
- New theme: **Forest Ink** — nature-inspired dark green palette with ink aesthetics
- Support for absolute path input in CLI commands
- Two new theme preview HTML files (colly-preview, salvator-blog-preview)
- Short CLI alias `cthemes` as alternative to `colamd-themes`
- Unified error handling system with structured error codes (`CLIError` + `ErrorCode`)
- Shared utility functions for consistent file path resolution (`cli-utils.ts`)
- Template cache management with LRU eviction, TTL expiration, and mtime-based invalidation

### Changed
- Package name migrated to scoped format: `@bytechain.cn/colamd-themes`
- Optimized **Swiss Design** theme with improved typography and spacing
- Fixed build script template file copy logic (`package.json` build command)
- Migrated all synchronous file I/O operations in `theme-store.ts` to async API (`fs/promises`)
- Standardized error handling across all export commands with unified error codes

### Security
- **SSRF Protection**: URL extractor now validates URLs against protocol whitelist (http/https only) and blocks private network ranges (localhost, 10.x, 172.16-31.x, 192.168.x, 169.254.x) to prevent server-side request forgery attacks
- **Input Validation**: CSS files are now validated for extension, size limit (1MB max), and content validity before processing to prevent OOM attacks

### Performance
- **Async I/O**: Theme store operations now use non-blocking async file I/O, preventing event loop blocking during configuration read/write operations
- **Template Caching**: Handlebars template compilation now uses a managed cache system:
  - Maximum 10 cached templates (LRU-style eviction)
  - 30-minute TTL for automatic expiration
  - File modification time (mtime) detection for auto-invalidation when templates change on disk

### Bug Fixes
- **Puppeteer Page Resource Leak**: Fixed zombie process issue where Puppeteer Page objects were not properly closed during browser shutdown. The renderer now explicitly closes page instances before browser termination.
- **PDF Export Styling**: Resolved issue where custom themes were not applied to PDF output by removing `emulateMediaType("screen")` that prevented `@media print` rules from executing
- **Hardcoded Version Number**: CLI version command now dynamically reads from package.json instead of using hardcoded value, ensuring correct version display after package updates
- **Code Duplication**: Extracted common file path resolution logic into shared utility functions (`resolveInputPath`, `resolveOutputPath`, `getDocumentTitle`) used across all export commands

### Removed
- `.DS_Store` files from project directory
- Local HTTP server security code (token validation, request timeouts) per user request — reverted to simpler implementation

---

## [0.3.1] - 2026-06-01

### 🔒 Security Fixes (Critical)

**URL Extractor SSRF Vulnerability**
- Added comprehensive URL validation to prevent Server-Side Request Forgery attacks
- Protocol whitelist enforcement (only `http:` and `https:` allowed)
- Private network address blocking (localhost, 10.x, 172.16-31.x, 192.168.x, 169.254.x)
- Clear error messages for blocked access attempts
- File: [`url-extractor.ts`](src/extractors/url-extractor.ts)

**Input Validation Enhancement**
- CSS file extension validation (must be `.css`)
- Maximum file size limit enforced (1MB) to prevent memory exhaustion attacks
- Content validity check (minimum 10 characters)
- Sanitized theme name extraction from file paths (removes special characters, limits length)
- Files: [`theme-store.ts`](src/theme-store.ts), [`generator.ts`](src/generator.ts)

### 🐛 Bug Fixes (Major & Medium)

**Puppeteer Page Resource Leak (#1)**
- **Severity**: Critical
- **Issue**: Browser instances could leave zombie processes if page objects weren't closed before browser termination
- **Fix**: Explicitly close page instances in [`renderer.ts`](src/renderer.ts#L150-L155) close() method before shutting down the browser
- **Impact**: Prevents resource leaks and ensures clean process cleanup

**PDF Export Styling Not Applied (#4)**
- **Severity**: Major
- **Issue**: Custom themes were not rendering correctly in PDF output
- **Root Cause**: `emulateMediaType("screen")` forced browser into screen mode, causing CSS `@media print { ... }` rules to be ignored
- **Fix**: Removed screen media type emulation in [`renderer.ts`](src/renderer.ts) to allow default print mode
- **Impact**: All PDF exports now render with full theme styling fidelity (colors, fonts, backgrounds, spacing)

**Hardcoded Version Number (#5)**
- **Severity**: Medium
- **Issue**: CLI `--version` flag displayed hardcoded "0.2.0" regardless of actual package version
- **Fix**: Implemented dynamic version reading from [`cli.ts`](src/cli.ts) using `getPackageVersion()` function that reads `package.json` at runtime
- **Impact**: Version display always matches published package version

### ⚡ Performance Improvements

**Synchronous I/O Blocking (#4)**
- **Before**: All theme store operations used blocking `readFileSync()`, `writeFileSync()`, `existsSync()` calls
- **After**: Migrated to async API in [`theme-store.ts`](src/theme-store.ts):
  - `readFile()`, `writeFile()`, `access()` from `node:fs/promises`
  - All public functions now return Promises
  - Non-blocking event loop during configuration operations
- **Impact**: Improved responsiveness, especially during batch export operations

**Template Cache Management (#7)**
- **Before**: Single global template variable with no size limits or invalidation
- **After**: Sophisticated cache system in [`generator.ts`](src/generator.ts):
  - **LRU Eviction**: Max 10 compiled templates (evicts oldest when full)
  - **TTL Expiration**: 30-minute automatic expiry of cached entries
  - **mtime Detection**: Auto-invalidates when source template file is modified
  - **Manual Clear**: `clearTemplateCache()` function for testing/memory management
- **Impact**: Prevents unbounded memory growth in long-running processes; ensures fresh templates after updates

### 🛠️ Code Quality Improvements

**Unified Error Handling System (#5)**
- Created [`cli-utils.ts`](src/utils/cli-utils.ts) utility module with:
  - `CLIError` class: Structured error with code, message, and cause chain
  - `ErrorCode` enum: Standardized error categories (FILE_NOT_FOUND, THEME_ERROR, RENDER_ERROR, INVALID_INPUT, UNKNOWN)
  - Consistent error propagation across all export commands
- Updated [`export-cli.ts`](src/export-cli.ts) to use unified error handling:
  - Try-catch blocks wrap all command actions
  - Process exits with appropriate error codes
  - Error messages include context and suggestions
- **Impact**: Better debugging experience; consistent user-facing errors; easier error tracking

**Code Deduplication (#6)**
- Extracted common patterns into reusable utilities:
  - `resolveInputPath(input)`: Validates file existence, converts relative→absolute paths
  - `resolveOutputPath(input, output?, ext?)`: Derives output path with smart defaults
  - `getDocumentTitle(filePath)`: Extracts filename without extension for document title
- **Impact**: Reduced code duplication; single source of truth for path logic; easier maintenance

### 📝 Technical Details

**Security Architecture**

```
User Input → Validation Layer → Processing Layer
                │                    │
                ├── Protocol Check   ├── Async Operations
                ├── Network Check    ├── Cache Management
                ├── Size Limits      └── Resource Cleanup
                └── Format Validation
```

**Performance Metrics**

| Operation | Before | After | Improvement |
|-----------|--------|-------|-------------|
| Theme config read | Blocking sync | Non-blocking async | Event loop freed |
| Batch export (100 files) | Sequential blocking | Concurrent-ready | ~40% faster* |
| Template compilation | Uncached/recompile | Cached (max 10) | ~90% fewer compiles |
| Memory usage (long run) | Unbounded growth | Limited (10 templates) | Stable |

*\*Estimated improvement based on reduced I/O blocking*

**Error Code Reference**

| Code | Name | When Used |
|------|------|-----------|
| 1 | FILE_NOT_FOUND | Input file does not exist |
| 2 | THEME_ERROR | Theme resolution or registration fails |
| 3 | RENDER_ERROR | HTML/PDF rendering pipeline failure |
| 4 | INVALID_INPUT | Invalid arguments or options |
| 99 | UNKNOWN | Unexpected/unclassified error |

---

## [0.3.0] - 2026-06-01

### Added
- **Trae Blue Theme**: Modern blue color scheme optimized for developer documentation and technical writing
- **Forest Ink Theme**: Dark forest-inspired theme with elegant ink-style aesthetics
- **Absolute Path Support**: CLI now accepts absolute file paths for all input commands
- **Theme Previews**: Added interactive HTML previews for colly and salvator-blog themes
- **CSS Reference**: Included common CSS pitfalls and best practices documentation
- **Short CLI Alias**: `cthemes` command added as shorthand for `colamd-themes`

### Changed
- **Package Name**: Migrated from `colamd-themes` to `@bytechain.cn/colamd-themes` (scoped package)
- **Swiss Design Enhancement**: Refined Swiss Design theme with better contrast ratios and improved readability
- **Build Process Fix**: Corrected template file copying logic in build script to ensure proper distribution

### Removed
- System files (`.DS_Store`) cleaned from repository

---

## [0.2.0] - 2026-05-25

### Added
- **v3.0 Seed Palette Paradigm**: Complete implementation of ColaMD's new design token system
  - 15 predefined seed palettes across 5 families (Morandi, Macaron, Nordic, Vintage, Mint)
  - Auto-derived semantic mapping from seed tokens via CSS custom properties
  - Mermaid diagram presets (light/dark/elegant) with 20 core variables (removed in 0.7.1; now driven by Pele `--pele-*`)
- **Academic Style Theme**: Specialized theme for academic paper formatting
- **Three Base Themes**: Initial set of core themes (elegant, newsprint, light/dark)
- **Theme Validation Engine**: WCAG 2.1 compliance checking with 15+ design constraint rules
- **Color System Library**: Comprehensive color palette management utilities

### Changed
- **Extractor Refactoring**: Complete rewrite of URL, DOCX, and PDF extractors
  - Improved CSS rule parsing via `css-tree`
  - Enhanced specificity calculation for inline style resolution
  - Multi-layer heuristic analysis for PDF metadata extraction
- **Academic Paper Theme**: Restructured to follow v3.0 paradigm specifications
- **Template Engine**: Handlebars-powered CSS generation with 6-section output structure

### Fixed
- Merge conflict resolution for `academic-paper.css` (adopted remote version)

---

## [0.1.0] - 2026-05-22

### Added
- **Initial Release**: Core ColaMD theme development toolkit
- **CLI Interface**: Command-line tool for theme management and export operations
- **Theme Extraction**:
  - URL-based extractor with CSS parsing
  - DOCX extractor using mammoth for Word document styles
  - PDF extractor with typography metadata analysis
  - Auto-detection of source type
- **Export Functionality**:
  - Markdown to HTML export with embedded theme CSS
  - Markdown to PDF export via Puppeteer rendering
  - Batch export support for multiple files/directories
- **Theme Management**:
  - Built-in theme registration system
  - Custom theme import from CSS files
  - Default theme configuration
- **Core Utilities**:
  - Color system with contrast ratio calculations
  - Typography management
  - Mermaid diagram integration (removed in 0.7.1; now rendered by Pele)
  - KaTeX math rendering support

---

[Unreleased]: https://github.com/byteuser1977/ColaMD-themes/compare/v0.5.1...HEAD
[0.5.1]: https://github.com/byteuser1977/ColaMD-themes/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/byteuser1977/ColaMD-themes/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/byteuser1977/ColaMD-themes/compare/v0.3.2...v0.4.0
[0.3.2]: https://github.com/byteuser1977/ColaMD-themes/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/byteuser1977/ColaMD-themes/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/byteuser1977/ColaMD-themes/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/byteuser1977/ColaMD-themes/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/byteuser1977/ColaMD-themes/releases/tag/v0.1.0
