# ColaMD Themes

[![DSH Skill](https://img.shields.io/badge/DSH%20Skill-supported-brightgreen?logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgdmlld0JveD0iMCAwIDI0IDI0Ij48cGF0aCBmaWxsPSIjZmZmZmZmIiBkPSJNOSAxNi4yIDQuOCAxMmwtMS40IDEuNEw5IDE5IDIxIDdsLTEuNC0xLjR6Ii8%2BPC9zdmc%2B)](https://github.com/deepseek-ai/deepseek-harness)
[![Awesome DSH](https://img.shields.io/badge/Awesome-DSH-black)](https://github.com/Dominic789654/awesome-deepseek-harness)
[![Awesome DSH Plugin](https://beancookie.github.io/awesome-dsh-plugin/badge.svg)](https://github.com/beancookie/awesome-dsh-plugin)

**Topics**: `dsh` `deepseek-harness` `colamd` `themes` `css` `markdown` `pdf` `html` `ppt` `slides` `skill` `ai-agent`

A theme development & export toolkit for [ColaMD](https://github.com/cola-md/cola-md) — the Agent-native Markdown editor. Extract visual formatting from web pages, Word documents, and PDFs (optionally with PPT slide styling), convert them into validated CSS theme files, convert Markdown documents into slide-deck Markdown, and export Markdown to standalone HTML or PDF with any theme applied.

## Related Projects

### ColaMD-extend — Desktop Editor & Rendering Engine

[ColaMD-extend](https://github.com/byteuser1977/ColaMD-extend) is the upstream cross-platform Markdown desktop editor and rendering engine used by this toolkit. It offers distraction-free WYSIWYG editing, live file synchronization, KaTeX math, Mermaid diagrams, built-in and custom themes, and PDF/HTML/Word export on macOS, Windows, and Linux.

Create or validate a CSS theme with this toolkit, then import it into ColaMD through **Theme → Import Theme** to use it in the desktop editor.

- [Project introduction & usage guide](https://github.com/byteuser1977/ColaMD-extend#readme)
- [Official website](https://colamd.com/)
- [Download the latest desktop release](https://github.com/byteuser1977/ColaMD-extend/releases/latest)

### vscode-colaview — ColaMD Preview for VS Code

[vscode-colaview](https://github.com/byteuser1977/vscode-colaview) brings the ColaMD rendering experience to VS Code. The **ColaView MD** extension provides live rich Markdown preview, KaTeX and Mermaid rendering, theme switching and custom theme imports, plus HTML, PDF, and Word export.

After installation, open a `.md` file and run **ColaView MD: Show Preview** from the Command Palette (`Ctrl+Shift+P`). Themes generated here can be imported with **ColaView MD: Import Custom Theme...** or placed in the workspace `.themes/` directory.

- [Project introduction & setup guide](https://github.com/byteuser1977/vscode-colaview#readme)
- [Install from Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=bytechain.vscode-colaview)

## Features

### Theme Extraction

- **URL** — fetch a web page, parse its CSS rules (via `css-tree`), resolve inline styles with specificity calculation, and derive a coherent theme palette
- **Local HTML template (`from-html`, v0.6.1+)** — extract from a local `.html` file; a sibling `template.json` (when present) supplies authoritative metadata (name, tagline, fonts, scheme, mood, density). Colors come from the template's `:root` custom properties via semantic-name matching with luminance/saturation heuristics as fallback; the palette is sanitized to satisfy the paradigm's luminance ordering (SL-04) and contrast rules (CR-02)
- **DOCX** — read Word document styles (H1–H6, tables, code blocks) via mammoth, map to theme variables
- **PDF** — extract typography metadata from PDF text using multi-layer heuristic analysis
- **Auto‑detect** — `extract` command automatically routes to the right extractor (local HTML, URL, DOCX, PDF)
- **PPT styling (`--ppt`, v0.6.0+, optional)** — extraction can also emit the `--slide-*` token section (ColaMD 2.7.13 slide layouts) into the generated theme. Presets mirror upstream voices: `serif` (magazine default), `sans` (Notion-like), `mono` (Writer-like). Since v0.6.1, `from-html` auto-detects the preset from the template's display font and, when the source provides design hints, derives a **full per-layout token set** (24 tokens): cover/section/closing title ladder from the template's own type scale, page title / KPI / quote / kicker / chrome / page padding tuned by mood (bold/quiet/tech), density, formality and scheme. Themes without design hints keep the brand-voice-only output

### Markdown → PPT Markdown (v0.6.0+)

- **`to-slides`** — convert a plain Markdown document into slide-deck Markdown: pages split with upstream pagination semantics (`---` via `@lezer/markdown`, the same parser family as the app), all eleven built-in layouts inferred from content structure (cover / section / agenda / kpi / timeline / steps / matrix / two-col / figure / quote / closing), deck chrome and per-page header blocks emitted with chapter tracking
- **Content adaptation (v0.7.0+, default on; `--no-adapt` off)** — the generator fits each page to its layout contract: adds `**row titles**`, downgrades kpi without numbers / timeline without dates to matrix, splits over-capacity lists into continuation pages (`label: 标题（续）`), splits oversized paragraphs at sentence boundaries, and gives a trailing quote its own page
- **Self-checked output** — the generated deck is validated against the directive contract (page-first placement, layout-name syntax, field-key whitelists, `slide-css` safety subset) plus the layout content contract (SLIDES-07) and an overflow estimate (SLIDES-08) before writing
- Full slide directive syntax and layout table: see [`skills/colamd-themes/SKILL.md`](skills/colamd-themes/SKILL.md) (幻灯片版式 chapter)

### PPT PDF (v0.7.0+)

- **`ppt <input>`** — one-shot: markdown → deck markdown → contract check → **16:9 slide PDF** → PDF-01…05 content check. Stops on the first failure with an actionable reason; `--md-only` stops after the deck
- **`export-slides <deck.md>`** — print an existing deck on the platform's slide sheets (deck chrome, hero centering, page breaks) at 1440×810pt (a 1920×1080 design space, same scale as presenting since 2.8.0). Pages that would overflow are scaled back onto one sheet by the platform's whole-page zoom, so PDF page count always equals deck page count
- Requires `@bytechain.cn/colamd@^2.8.0` whose lib entry exposes the slide export API; older platforms fail with the exact upgrade command

### HTML / PDF Export

- **`export-html`** — render Markdown to a standalone HTML document with theme CSS embedded, Mermaid diagrams and KaTeX math fully rendered
- **`export-pdf`** — render Markdown to PDF via Puppeteer (Chromium); theme colors are preserved with `print-color-adjust: exact`. **Every export is content-checked afterwards (v0.6.2)** — paper size, page count, blank pages and deck chrome (PDF-01…05) — and a standalone `check-pdf` command inspects any existing PDF; slide decks enforce 16:9 paper (1440×810pt) and deck-page-count parity
- **`export`** — batch export multiple files or entire directories to HTML, PDF, or both at once (`--format html,pdf` renders both artifacts in a single renderer/browser lifecycle)
- **Token-saving exports (v0.5.8+, default on)** — when the source markdown contains no math (`$$`, `$...$`, `\(..\)`, `\begin{..}`), the inlined base64 KaTeX math fonts (≈96% of the embedded CSS) are stripped from the export artifact, shrinking a typical export from ~1.5 MB (~400k tokens) to ~57 KB (~15k tokens) — ideal when an AI/LLM agent reads the output back. Math documents keep their fonts automatically; `--keep-fonts` forces full font embedding. Money mentions like `$1.5M` are correctly ignored by the math detector
- Powered by `@bytechain.cn/colamd/renderer` (2.x library build, requires `@bytechain.cn/colamd@^2.8.0`) — the same CM6 editor as the app runs headless via Puppeteer. Theme CSS is consumed directly as `:root` declarations, `buildExportHTML({ title })` serializes only contract live variables, and mermaid diagrams (Pele SVG) / KaTeX math stay fully rendered offline. Built-in theme names resolve their local contract CSS first. Generated themes target the **2.8.0 contract** (variable set unchanged since 2.7.7), so they carry over unchanged.

### Theme Management

- **`set-theme`** — configure default export theme, register custom CSS themes, switch between built-in themes
- Built-in themes: `light`, `dark`, `elegant`, `newsprint`
- Custom themes: any `.css` file registered by name, referenced in exports
- **Using themes in the ColaMD 2.7.7+ app** — import via *Theme > Import Theme* or drop the `.css` into `~/.colamd/themes/`. The app ships its own built-in `elegant`; rename our `elegant.css` (e.g. `elegant-brick.css`) before importing to avoid a name clash.

### Validation & Color Systems

- **Contrast Engine** — WCAG 2.1 relative luminance & contrast ratio calculations
- **Paradigm Validator** — 15+ design constraint rules (CR, HR, SL, NT, BD, MP, FP, FS, SH) with auto-fix suggestions
- **Color System Library** — 15 predefined seed palettes across 5 families (Morandi, Macaron, Nordic, Vintage, Mint)
- **2.7.13 CSS Contract Validator** — flags dead selectors (`#write`, `.ProseMirror`, `body.theme-custom`), dead variables (`--mermaid-*`, `--radius-*`, `--font-size-root`…), `pt` units, and vertical padding on quote/code lines
- **Slide rule validators (v0.6.0+)** — theme side: unknown `--slide-*` tokens (SLIDE-01), structure selectors must live under `body.presenting` / `body.slides-printing` (SLIDE-02), CJK + generic title font stacks (SLIDE-03); deck side (`validate <deck.md>`): page-first directive placement (SLIDES-01), layout-name syntax (SLIDES-02), unknown-layout warning (SLIDES-03), field-key whitelists (SLIDES-04/05), `slide-css` safety subset rejecting `position: absolute/fixed` / `z-index` / pseudo-protocol URLs (SLIDES-06)
- **Contract verified** — all 16 shipped themes audited against the frozen live-variable set (contract unchanged through 2.7.13) and smoke-tested on the 2.7.13 export pipeline: zero `.cm-md-*` hook drift, all `:root` live variables and `--pele-*` overrides consumed, exports carry exactly the 27 contract live variables
- **Pele Diagram Colors** — 9 `--pele-*` variables derived from `--code-block-bg` / `--code-block-text` / `--link-color`, replacing the 20 Mermaid variables
- **Platform backward compatibility (v0.5.3+, single contract v0.6.0+)** — [`src/compat.ts`](src/compat.ts) probes the installed `@bytechain.cn/colamd` version and its `themes/contract.json` for contract drift (only `2.7.13` is accepted — the live/dead variable set is identical to the previous anchor, themes carry over unchanged), and detects the **slide layout system** (`slidesSupported`: version ≥ `2.7.13-rc.1` or rc.2-specific CSS markers); `validate` prints a "平台兼容" report line including 幻灯片版式 support, and the renderer verifies the export API surface (`applyTheme` / `setMarkdown` / `ensureAllPluginsRendered` / `buildExportHTML`) before rendering. Platform upgrades produce actionable diagnostics (version + fix command) instead of cryptic mid-render failures

### Security & Performance (v0.4.0+)

- **SSRF Protection** — URL extractor validates against protocol whitelist and blocks private network access to prevent Server-Side Request Forgery attacks
- **Input Validation** — CSS files validated for extension, size limit (1MB max), and content validity to prevent OOM attacks
- **Async I/O** — Non-blocking file operations for improved responsiveness during batch exports
- **Template Caching** — LRU-style cache (max 10 templates) with TTL expiration (30min) and mtime-based auto-invalidation for stable memory usage
- **Unified Error Handling** — Structured error codes (`CLIError` + `ErrorCode`) across all commands for consistent debugging experience
- **Resource Cleanup** — Explicit Puppeteer page cleanup prevents zombie processes and resource leaks

### CSS Template Engine

Handlebars-powered template produces ColaMD 2.7.13 contract CSS (≤300 lines):

| Section | Content |
|---------|---------|
| 1 | Design Tokens — `:root` seed palette (11 vars), 14 semantic colors, fonts, metrics, 9 `--pele-*` |
| 1.5 | PPT / Slides (optional, `--ppt`) — `--slide-*` tokens (2.7.13), preset voice + brand fonts |
| 2 | Editor DOM — `#editor .cm-content` + `.cm-md-*` (headings, inline, quote, code block, table, indent) |
| 3 | Exported HTML — `.colamd-document` color layer for semantic tags |
| 4 | `@media print` — print-color fidelity only (screen rules already apply) |

### MCP Server (Model Context Protocol)

Full MCP server for AI-native integration — connect ColaMD-themes to Chatbox, Cursor, Claude Desktop, Continue, and all MCP-compatible clients.

- **14 MCP tools** covering theme extraction, export, validation, and management
- **Stdio transport** — zero network config, direct process communication
- **Chinese theme name support** — non-ASCII names handled via smart path resolution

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
| Export | `export_html` | Markdown to HTML |
| | `export_pdf` | Markdown to PDF |
| | `export_batch` | Batch export |
| Slides | `ppt` | One-shot: Markdown → deck → 16:9 PDF |
| | `to_slides` | Markdown → deck markdown |
| | `export_slides` | Deck markdown → 16:9 PDF |
| | `check_pdf` | PDF content checks (PDF-01…05) |

### Multi-Agent Skill

Universal skill definitions for 6 AI coding agents (7 outputs — Trae gets both workspace rules and a project skill), auto-generated from a single source:

| Agent | Skill Path | Frontmatter |
|-------|-----------|-------------|
| **Claude Code** | `.claude/skills/colamd-themes.skill.md` | `name`, `description` |
| **OpenCode** | `.opencode/skills/colamd-themes/SKILL.md` | `name`, `version`, `user-invocable`, `allowed-tools`, `hooks` |
| **OpenClaw** | `.openclaw/skills/colamd-themes/SKILL.md` | `id`, `name`, `version`, `icon`, `author`, `homepage`, `metadata.openclaw.os` |
| **Hermes** | `.hermes/skills/tools/colamd-themes/SKILL.md` | `name`, `version`, `author`, `license`, `metadata.hermes.tags`, `prerequisites` |
| **Trae (rules)** | `.trae/rules/colamd-themes.md` | Plain Markdown (no frontmatter) |
| **Trae (skill)** | `.trae/skills/colamd-themes/SKILL.md` | `name`, `description` (single-line plain scalar) |
| **DeepSeek Harness** | `.dsh/skills/colamd-themes/SKILL.md` | `name`, `version`, `description`, `metadata.dsh.tags`, `prerequisites` |

**Architecture:**

```
skills/colamd-themes/SKILL.md       ← Canonical source (single source of truth)
        │
        ▼
skills/build-skills.js              ← Cross-platform launcher (bash passthrough)
        │
        ├──→ .claude/skills/colamd-themes.skill.md
        ├──→ .opencode/skills/colamd-themes/SKILL.md
        ├──→ .openclaw/skills/colamd-themes/SKILL.md
        ├──→ .hermes/skills/tools/colamd-themes/SKILL.md
        ├──→ .trae/rules/colamd-themes.md
        ├──→ .trae/skills/colamd-themes/SKILL.md
        └──→ .dsh/skills/colamd-themes/SKILL.md
```

**Regenerate all agent skills:**

```bash
npm run build:skills            # generate all (cross-platform, works without bash on PATH)

# Or generate for a single agent:
npm run build:skills -- claude
npm run build:skills -- opencode
npm run build:skills -- openclaw
npm run build:skills -- hermes
npm run build:skills -- trae
npm run build:skills -- trae-skill
npm run build:skills -- dsh
```

To customize: edit `skills/colamd-themes/SKILL.md`, then run `npm run build:skills`.

### DSH Plugin (dsh-market)

The package is also a **DSH (DeepSeek Harness) plugin bundle** installable from dsh-market. Inside a DSH profile it ships three kinds of capability at once:

1. **Agent skill** — the bundled `colamd-themes` skill (theme extraction / validation / slides / export), registered with the Harness `skills` service
2. **UI integration** — a composer theme chip, a sidebar preview tab, an in-place Markdown renderer with slide mode, file export and a fullscreen present window
3. **CLI bins** — `colamd-themes` / `cthemes`, available to profile agents after install

Install from a DSH profile (once published to npm): add `@bytechain.cn/colamd-themes` through the dsh-market UI, or run `dsh plugin --profile <name> add @bytechain.cn/colamd-themes`.

#### Architecture

| Piece | File | Role |
|------|------|------|
| Plugin contract | [`cordis.patch.yml`](cordis.patch.yml) | `package.json` declares `dsh.bundle.patch`; the patch inserts the `colamd-themes` Cordis entry into the profile composition |
| Host entry | [`src/dsh-plugin.ts`](src/dsh-plugin.ts) | Exports the Cordis protocol (`name` / `inject: ["skills", "webServer"]` / `apply`). Registers the bundled `skills/colamd-themes/SKILL.md` via `ctx.skills.registerProvider` (same provider protocol as the bundled dsh-ppt plugin) and mounts the six HTTP routes below on the Harness `webServer` service. If a service is unavailable the entry only warns — the skill registration and the CLI bins keep working |
| Client entry | [`client/client.js`](client/client.js) | Hand-written client bundle (`dsh.client` in `package.json`, no build step, React only). Mounts three seats: the composer theme chip (`conversation.input.left`), the `colamd-themes-preview` sidebar tab (`sidebar.right.pane.tab`) and the document toolbar chips (`sidebar.right.tab.document` / `sidebar.right.tab.document.action`) |
| Theme catalog | [`src/dsh-theme-catalog.ts`](src/dsh-theme-catalog.ts) | Parses `themes/*.css` banner comments and `:root` seed colors into catalog entries (title / subtitle / tone / accent temperature / tokens); 15 s TTL cache with in-flight dedup — a broken stylesheet never takes the catalog down |
| Preview renderer | [`src/dsh-preview.ts`](src/dsh-preview.ts) | Self-contained Markdown→HTML renderer plus a standalone document template, a shadow-DOM fragment renderer and the slide deck renderer. Previews need no `@bytechain.cn/colamd` at runtime; theme CSS is fully isolated inside an iframe or shadow root and never touches the app DOM |
| Export writers | [`src/dsh-export.ts`](src/dsh-export.ts) · [`src/dsh-office.ts`](src/dsh-office.ts) · [`src/dsh-zip.ts`](src/dsh-zip.ts) | Puppeteer PDF printing plus a zero-dependency OOXML builder — `buildDocx` / `buildPptx` over a STORE zip writer (CRC32, UTF-8 file-name flag, reproducible timestamps) |

> **Skill source**: `skills/colamd-themes/SKILL.md` is the single source of truth — the runtime provider registers that body directly and supplies `name` / `description`, so it needs no frontmatter. `.dsh/skills/colamd-themes/SKILL.md` is the workspace copy generated from the same body by `npm run build:skills -- dsh`, adding the DSH frontmatter; regenerate it after editing the source.

#### Using the UI

- **Relative images** — `![](assets/whiteboard.jpg)` resolves against the open document's own path (`props.absolutePath` / `props.resourceAddress`) on the host. Preview, fullscreen and PDF export inline the file as a data URL, so local photos and whiteboard shots no longer 404 inside the shadow DOM. Remote URLs stay untouched; absolute paths and `file://` sources are supported, with a 24 MB per-file cap
- **Pick a theme** — the **主题** chip in the composer tool row opens a card grid of every theme; each thumbnail is painted with that theme's own seed tokens, so light/dark and warm/cool are visible at a glance. The panel has search and 全部 / 浅色 / 深色 / 暖调 / 冷调 grouping; picking a card writes the selection and the sidebar preview re-renders immediately
- **Preview in the sidebar** — the `colamd-themes-preview` tab shows the selected theme's sample document in an iframe, with ‹ › theme stepping, narrow/wide layout and reload; selection changes refresh it via a `v=` timestamp
- **Render Markdown in place** — opening a Markdown file (`md` / `markdown` / `mdx`) in the right sidebar offers **ColaMD 主题** in the renderer dropdown (renderer id `@bytechain.cn/colamd-themes/document` on `documentPreviews`). The host's `POST /render` returns a themed fragment that the body mounts in a shadow root: `renderThemeFragment` rewrites the theme's `:root` to `:host` and flattens the standalone `body` layer, so theme styling neither leaks out nor needs an exported HTML file. A theme chip in the document title bar opens the same searchable, category-grouped panel and switches the theme in place, staying in sync with the composer chip and the preview tab
- **Slide mode** — the `文稿 / 幻灯片` chip switches the preview to the upstream ColaMD-extend deck contract: `---` separates pages, a page may open with a `<!-- slide: <layout>` block carrying `kicker:` / `label:` / `chapter:` fields, and deck-wide chrome comes from `<!-- deck-brand: … -->`-style directives. All eleven layouts (`cover`, `section`, `agenda`, `kpi`, `timeline`, `steps`, `matrix`, `two-col`, `figure`, `quote`, `closing`) follow the upstream `slides.css` rules — kicker above the title, first paragraph promoted to a lead, brand + hairline in the header, brand and page number in the footer. Sizes scale with the page width (`cqw`) and can be overridden by the theme's `--slide-*` tokens; overflowing content re-paginates and a fit-to-page script steps the scale down. Serif `--slide-title-font` stacks get `var(--font-body)` inserted before the first CJK serif family, so Chinese titles follow the document body font (Noto Sans SC / PingFang / Microsoft YaHei) rather than Noto Serif SC, Songti SC or SimSun, while Latin keeps the theme's display face; themes that deliberately put a CJK serif first are left untouched
- **Export** — the `导出` chip offers, per mode, and always prints the page's own CSS rather than a re-implementation:
  - slide mode: **Slide PDF (16:9)** — one slide per page on the 1920×1080 design space (1440×810 pt in the PDF), auto-fit re-run under print media — plus **Slide PPT (.pptx)**
  - document mode: **Document PDF (A4)** and **Word (.docx)**
  - The PPTX is written by the zero-dependency OOXML builder as explicit text boxes (kicker, accent title, body, bullets, optional code frame) so it stays editable, but it is **best-effort**: PowerPoint keeps text boxes fixed instead of scaling them with the page, so `--slide-*` tokens, columns and hairlines will not match 1:1 — use the slide PDF when you need exactly what the page shows. `format=pptx` is accepted only with `mode=slides` (document mode answers 400 `bad-format`)
  - PDFs are printed through the host's puppeteer (print media + `document.fonts.ready` + zero page margins with per-page cloned `15mm 14mm` padding and a full-bleed `--page-bg`)
- **Fullscreen present** — the `全屏` chip (and the preview tab's own button) opens a real detached window instead of the sidebar. Because the Electron shell only lets `window.open()` reach `http://127.0.0.1|localhost`, the host renders the page and hands back a one-time URL. Slide decks page with `←/→`/space, jump with `Home`/`End`, toggle fullscreen with `F`, and flip on half-screen clicks; documents get a centred 920px column

#### HTTP API

All routes are mounted `exact` under `/api/bytechain/colamd-themes` on the Harness `webServer` service. Writes only accept same-origin requests (`sec-fetch-site` / `origin` checked; anything else answers 403 `untrusted-origin`).

| Route | Method | Purpose |
|-------|--------|---------|
| `/catalog` | GET | Theme catalog + current selection |
| `/preview` | GET `?theme=&mode=&width=` | Standalone preview HTML (20 s mtime cache; width 320–1600) |
| `/render` | POST `{markdown, theme?, mode?}` ≤4 MiB | Themed fragment for shadow-DOM mounting; unknown theme falls back to the current selection |
| `/selection` | GET / POST `{theme}` | Read / write the UI selection — persisted to `~/.colamd-themes/dsh-ui.json`, validated against the catalog (unknown ids fall back to `elegant`) |
| `/export` | POST `{format, mode?, markdown, theme?, title?}` | Binary download (`pdf` / `docx` / `pptx`); filename via RFC 5987 `content-disposition`; missing Chromium answers 503 with an actionable hint |
| `/present` | GET `?token=` · GET `?theme=&mode=` · POST | Fullscreen delivery: POST stores rendered HTML under a UUID token (10-minute TTL, 24 slots) and answers `{ ok, url }`; token-less GET renders the sample deck for the preview tab |

#### Compatibility

- **Runtime peer** — `@deepseek-ai/dsh-skill` is declared as an *optional* peer (`^0.2.0-rc || ^0.2.1-rc || … || ^0.2.9-rc`; semver's prerelease rule forces one comparator per rc patch line, so every 0.2.x rc release (0.2.0–0.2.9) is accepted without further edits; 0.1.x and 0.3+ host lines are out of scope). The market checks it against the DSH runtime version, while standalone `npm install` is unaffected
- **Backward compatibility** — the runtime consumes only the stable `BUNDLED_SKILL_RANK` constant, and the host entry's `apply()` tolerates skills-service protocol drift (warning instead of a broken profile load)
- **Platform compat layer** — [`src/compat.ts`](src/compat.ts) probes the installed `@bytechain.cn/colamd` version and its `themes/contract.json` for contract drift, and the renderer verifies the export API surface at init; platform upgrades are diagnosed clearly at `cthemes validate`/export time instead of failing cryptically
- **Bundle contents** — `dist/` (CLI + host entry + preview/slide renderers + OOXML writers), `client/` (client bundle), `themes/` (57 contract CSS theme files plus 12 ColaMD built-in themes under `themes/core/`, all passing `validate`), `skills/` (bundled skill), `cordis.patch.yml`

## Installation

```bash
git clone git@github.com:byteuser1977/ColaMD-themes.git
cd ColaMD-themes
npm install
npm run build
```

`npm run build` also validates the runtime bundle (`dist/dsh-plugin.js`, `dist/dsh-preview.js`, `dist/templates/slides.css`) and exits non-zero if any is missing — rerun it after pulling changes instead of copying `dist` by hand.

For development with hot‑reload:

```bash
npx tsx src/cli.ts <command>
```

## Usage

The package provides two equivalent CLI commands:

- **`colamd-themes`** — full command name
- **`cthemes`** — short alias (recommended for frequent use)

Examples below use the short alias `cthemes`, but you can substitute `colamd-themes` interchangeably.

### Extract a theme from a URL

```bash
cthemes from-url "https://example.com" --name my-theme
```

### Extract from a Word document

```bash
cthemes from-docx report.docx --name corporate-theme
```

### Extract from a PDF

```bash
cthemes from-pdf paper.pdf --name academic-theme
```

### Extract from a local HTML template (v0.6.1+)

```bash
# A sibling template.json (name/tagline/typography/scheme/mood) is used when present
cthemes from-html templates/vellum/template.html -n vellum --ppt -o themes/vellum.css

# Batch: extract every template in a directory (--ppt with no value trusts the
# preset auto-detected from each template's display font)
Get-ChildItem templates -Directory | ForEach-Object {
  cthemes from-html "$($_.FullName)\template.html" -n $_.Name --ppt -o "themes/$($_.Name).css"
}
```

### Extract with PPT slide styling (optional, off by default)

```bash
# Also emit --slide-* tokens with the sans preset (serif | sans | mono)
cthemes from-url "https://example.com" --name my-brand --ppt sans

# --ppt with no preset: keep the extractor's auto-detected preset (from-html templates)
cthemes from-html template.html --ppt
```

### Convert Markdown into a 16:9 slide PDF

```bash
# One-shot: deck markdown + validated 16:9 PDF (recommended)
cthemes ppt report.md -t elegant

# Deck markdown only
cthemes ppt report.md --md-only

# Step-wise: deck → PDF
cthemes to-slides report.md -o report.slides.md
cthemes export-slides report.slides.md -t elegant -o report.slides.pdf
```

### Convert Markdown into slide-deck Markdown

```bash
# Auto-infer all 11 layouts + deck chrome, self-checked output
cthemes to-slides report.md -o report.slides.md

# Keep author content verbatim (no adaptation)
cthemes to-slides report.md --no-adapt

# With deck chrome fields
cthemes to-slides report.md --deck-brand "ColaMD" --deck-title "Q4 Review" --deck-meta "2026.11"

# Validate a generated (or hand-written) deck against the directive contract
cthemes validate report.slides.md
```

### Auto‑detect source type

```bash
cthemes extract source.docx --name auto-theme
```

### Validate a theme (or a slide deck)

```bash
# Theme CSS: 2.7 contract + paradigm rules + slide token rules
cthemes validate themes/my-theme.css

# Slides markdown: directive contract checks (page-first, layout names, field keys, slide-css safety)
cthemes validate report.slides.md
```

Intentional design-identity deviations (saturation of the paper, a decorative accent
below text-contrast thresholds) can be declared machine-readably in the theme file so
`validate` stays green in batch/CI while still reporting them under `waived`:

```css
/* colamd-allow: SL-01, CR-04 */
```

Only `SL-` / `CR-` / `NT-` identity rules are waivable — contract rules (`CSS-*`,
`SLIDE-*`, `SLIDES-*`) can never be waived, and a real contrast problem must be fixed
by darkening the text color rather than waived.

### List themes and color systems

```bash
cthemes list
cthemes color-systems
```

### Export to HTML

```bash
# Single file with a built-in theme
cthemes export-html document.md -t elegant -o output.html

# With a custom theme
cthemes export-html document.md -t my-brand -o output.html
```

### Export to PDF

```bash
# Single file
cthemes export-pdf document.md -t dark -o output.pdf

# With page format
cthemes export-pdf document.md -t elegant --format Letter -o output.pdf
```

### Batch export

```bash
# Multiple files to HTML
cthemes export docs/*.md --format html -t light -d output/

# Directory of Markdown files to PDF
cthemes export docs/ --format pdf -t elegant -d output/

# Both formats in one pass (shared renderer/browser startup)
cthemes export docs/ --format html,pdf -t elegant -d output/
```

### Theme management

```bash
# Set a built-in theme as default
cthemes set-theme elegant --default

# Register a custom theme from a CSS file
cthemes set-theme my-brand --css themes/swiss-design.css

# Register and set as default
cthemes set-theme my-brand --css themes/swiss-design.css --default

# Unregister a custom theme
cthemes set-theme my-brand --remove
```

### All commands

| Command | Description |
|---------|-------------|
| `from-url <url>` | Extract theme from a web page URL |
| `from-docx <file>` | Extract theme from a .docx document |
| `from-html <file>` | Extract theme from a local HTML file (sibling `template.json` used as metadata when present) |
| `from-pdf <file>` | Extract theme from a PDF document |
| `extract <source>` | Auto-detect source type (local HTML / URL / .docx / .pdf) and extract theme |
| `to-slides <input>` | Convert a Markdown document into slide-deck Markdown (auto-inferred layouts) |
| `ppt <input>` | One-shot: deck markdown + validated 16:9 slide PDF (PDF-01…05 checked) |
| `export-slides <input>` | Export a deck markdown → 16:9 slide PDF (1440×810pt) |
| `color-systems` | List 15 built-in color systems |
| `list` | List all generated themes |
| `validate <file>` | Validate a theme CSS (2.8 contract + paradigm + slide token rules) or a slides markdown file (directive contract); with a platform compat report |
| `check-pdf <file>` | Content-check an exported PDF: paper size, page count, blank pages, deck chrome (PDF-01…05); `-d <deck.md>` enables slide parity checks |
| `set-theme <name>` | Set, register, or remove export themes |
| `export-html <input>` | Export Markdown → standalone HTML |
| `export-pdf <input>` | Export Markdown → PDF |
| `export <inputs...>` | Batch export multiple files or directories |

### Extract options

| Flag | Description |
|------|-------------|
| `-n, --name` | Theme name (derived from source by default) |
| `-o, --output` | Output CSS file path |
| `-d, --themes-dir` | Themes directory (default: `themes/`) |
| `-c, --color-system` | Force a color system |
| `-A, --auto-match` | Auto-match a color system from the extracted palette |
| `--ppt [style]` | Also emit PPT `--slide-*` tokens (2.7.13 slides); optional preset `serif` (default) / `sans` / `mono`. Off by default. A valueless `--ppt` keeps the preset auto-detected by the extractor (from-html templates) |

### to-slides options

| Flag | Description |
|------|-------------|
| `-o, --output` | Output `.md` path (default: `<input>.slides.md`) |
| `--deck-brand` | Deck chrome brand (footer-left serif text) |
| `--deck-title` | Deck chrome title (overrides frontmatter / first h1) |
| `--deck-meta` | Deck chrome meta (chrome-right fallback, e.g. date) |
| `--deck-logo` | Deck chrome logo path (relative to the output file) |
| `--no-adapt` | Keep author content verbatim (default: adapt to the layout contracts) |

### ppt options

| Flag | Description |
|------|-------------|
| `-t, --theme` | Theme name (built-in, custom, or CSS path) |
| `-d, --output-dir` | Output directory (default: alongside the input) |
| `--deck-brand/-title/-meta/-logo` | Deck chrome fields |
| `--no-adapt` | Keep author content verbatim |
| `--md-only` | Stop after the deck markdown (skip the PDF) |
| `--json` / `--verbose` | One-line JSON result / detail lines |

### Export options

| Flag | Description |
|------|-------------|
| `-t, --theme` | Theme name (built-in, custom, or CSS file path) |
| `-o, --output` | Output file path |
| `-d, --output-dir` | Output directory for batch export |
| `--format` | Batch format: `html`, `pdf`, or a comma-separated combo like `html,pdf` (default: `html`) |
| `--format` | PDF page size: `A4`, `Letter`, `A3` (default: `A4`) |
| `--keep-fonts` | Keep inlined base64 math fonts (default strips them when the source has no math) |

## How It Works

### Theme Extraction Pipeline

```
Source (URL / .docx / .pdf)
    │
    ▼
┌─────────────────────┐
│  Extractor          │  Parse → raw ThemeStyle
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Color System       │  Match → 15 built-in palettes
│  Validators         │  WCAG contrast + paradigm + 2.7.13 contract
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Template Engine    │  Handlebars → 2.7.13 CSS (≤300 lines)
└──────────┬──────────┘
           │
           ▼
  themes/<name>.css
```

### Export Pipeline

```
Markdown file
    │
    ▼
┌─────────────────────────────────────────────┐
│  Puppeteer (headless Chromium)              │
│  ┌───────────────────────────────────────┐  │
│  │  Local HTTP Server                    │  │
│  │  serves @bytechain.cn/colamd/renderer │  │
│  │  (same-origin, no CORS)              │  │
│  └──────────────┬────────────────────────┘  │
│                 │                            │
│  createColaMDEditor({ editable: false })     │
│  applyTheme(name, customCSS?)                │
│  setMarkdown(content)                        │
│  ensureAllPluginsRendered()  ← mermaid/KaTeX │
│                 │                            │
│  ┌──────────────┴──────────────┐             │
│  │  buildExportHTML({title}) → .html │       │
│  │  page.pdf()        → .pdf   │             │
│  └─────────────────────────────┘             │
└─────────────────────────────────────────────┘
```

## Design Paradigm (2.7.13 contract)

Full specification: [`templates/theme-paradigm.md`](src/templates/theme-paradigm.md).

### Core Principles

| Principle | Description |
|-----------|-------------|
| **Variable-first** | All colors, fonts, sizes, spacing as CSS custom properties. No raw values in selectors |
| **Modular** | Theme = variables + minimal selector tweaks. Built-in systems inherit automatically |
| **Semantic** | `--link-color` not `--color-blue`; `--font-body` not `--font-sans` |
| **Derivable** | Full theme from 11 seed tokens + 3 font stacks. AI agents modify only Section 1 |
| **Print-faithful** | Export prints the current window, so screen rules apply as-is; `@media print` only adds `print-color-adjust` |
| **No dead rules** | CodeMirror 6 has no `#write`, `.ProseMirror`, `<h1>` or `<blockquote>` elements — only `.cm-md-*` line classes |

### Contrast Requirements (WCAG 2.1)

| Rule ID | Level | Requirement | Threshold |
|---------|-------|-------------|-----------|
| CR-01 | MUST | Body text vs background | ≥ 7:1 (AAA) |
| CR-02 | MUST | Secondary text vs background | ≥ 4.5:1 (AA) |
| CR-03 | MUST | Dimmed text vs background | ≥ 3:1 (AA large) |
| CR-04 | MUST | Accent color vs background | ≥ 4.5:1 (AA) |
| CR-05 | SHOULD | Inline code bg vs background | ≥ 1.5:1 |

## Project Structure

```
ColaMD-themes/
├── skills/
│   ├── colamd-themes/SKILL.md              # Canonical skill source
│   └── build-skills.js                     # Cross-platform launcher (generates agent files)
├── .claude/skills/colamd-themes.skill.md   # Claude Code skill
├── .opencode/skills/colamd-themes/SKILL.md # OpenCode skill
├── .openclaw/skills/colamd-themes/SKILL.md # OpenClaw skill
├── .hermes/skills/tools/colamd-themes/     # Hermes skill
├── .trae/rules/colamd-themes.md           # Trae rules
├── .trae/skills/colamd-themes/            # Trae project skill
├── cordis.patch.yml                        # DSH plugin bundle patch (dsh-market)
├── client/
│   └── client.js                           # DSH client bundle: composer theme chip + sidebar preview
├── package.json
├── tsconfig.json
├── themes/                                  # Generated CSS themes
├── src/
│   ├── cli.ts                               # CLI entry point
│   ├── index.ts                             # Public API exports
│   ├── models.ts                            # ThemeStyle / SeedPalette types
│   ├── generator.ts                         # Handlebars → CSS pipeline
│   ├── renderer.ts                          # Puppeteer HTML/PDF export engine
│   ├── export-cli.ts                        # Export CLI commands
│   ├── theme-store.ts                       # Theme config persistence (async API)
│   ├── dsh-plugin.ts                        # DSH host entry (skill provider + UI HTTP routes)
│   ├── dsh-theme-catalog.ts                 # themes/*.css → catalog entries (title/tone/accent/tokens)
│   ├── dsh-preview.ts                       # Self-contained Markdown → standalone preview document
│   ├── compat.ts                            # Platform compat layer (dual contract + slides probe + renderer API probe)
│   ├── slides.ts                            # PPT --slide-* tokens, presets & brand derivation (2.7.13)
│   ├── slides-markdown.ts                   # Markdown → slide-deck conversion + directive contract validation
│   ├── utils/
│   │   └── cli-utils.ts                     # Shared utilities & error handling
│   ├── color-utils.ts                       # Color manipulation utilities
│   ├── contrast.ts                          # WCAG 2.1 luminance & contrast
│   ├── validators.ts                        # Paradigm validation engine
│   ├── color-systems.ts                     # 15 predefined seed palettes
│   ├── docx-style-paradigm.ts              # Document style specification
│   ├── extractors/
│   │   ├── base.ts                          # Extractor interface
│   │   ├── url-extractor.ts                 # URL → ThemeStyle
│   │   ├── docx-extractor.ts                # DOCX → ThemeStyle
│   │   └── pdf-extractor.ts                 # PDF → ThemeStyle
│   └── templates/
│       ├── template.css                     # Paradigm companion CSS
│       ├── theme-paradigm.md               # v4.0 design specification (2.7.13 contract)
│       └── theme-template.hbs              # Handlebars CSS template
└── tests/
```

## Tech Stack

| Component | Library | Purpose |
|-----------|---------|---------|
| Runtime | Node.js + TypeScript | ESM modules, strict typing |
| CLI framework | Commander.js | Argument parsing, subcommands |
| CSS templating | Handlebars | 2.7.13 contract CSS generation |
| HTML parsing | Cheerio | DOM traversal for URL extraction |
| CSS parsing | css-tree | CSS rule AST parsing |
| DOCX parsing | Mammoth | Word → HTML conversion |
| PDF parsing | pdf-parse | PDF text extraction |
| HTTP client | Axios | Web page fetching |
| Browser engine | Puppeteer | Headless Chromium for HTML/PDF export |
| Editor engine | @bytechain.cn/colamd | CM6-based Markdown renderer (2.7.13 anchor; slide layouts stable) |
| Slide parsing | @lezer/markdown | Markdown → slide-deck conversion (same parser family as upstream) |
| Terminal output | Chalk + Ora | Colored text + spinners |

## License

MIT
