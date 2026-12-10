[English](Exporting) | [简体中文](Exporting-zh)

# Exporting

The toolkit has four export commands. All of them render through the same `@bytechain.cn/colamd` engine used by the ColaMD app, so what you see in the editor is what the export produces.

## Export commands

| Command | Output |
|---|---|
| `export-html <input.md>` | Standalone HTML with embedded theme CSS, Mermaid, and KaTeX |
| `export-pdf <input.md>` | Document-style PDF (A4 / Letter / A3) |
| `export-slides <deck.md>` | 16:9 slide PDF at 1440×810pt |
| `export <inputs...>` | Batch HTML / PDF for files or a directory |

## HTML export

```bash
cthemes export-html report.md -t elegant -o report.html
cthemes export-html report.md -t ./themes/vellum.css -o report.html
```

The artifact is a single self-contained HTML file:

- theme CSS is embedded;
- only contract live variables are serialized;
- Mermaid is pre-rendered as Pele SVG;
- KaTeX formulas are rendered and their fonts embedded when needed.

Open the file offline in any modern browser; no server or editor is required.

## Document PDF export

```bash
cthemes export-pdf report.md -t elegant -o report.pdf
cthemes export-pdf report.md -t dark --format Letter -o report-letter.pdf
```

- Page sizes: `A4` (default), `Letter`, `A3`.
- Print media is used intentionally; `print-color-adjust: exact` keeps theme colors.
- The PDF is produced by Puppeteer `page.pdf()` from the exported HTML.
- Do not emulate the `screen` media type during printing; the theme's `@media print` rules must apply.

## Slide PDF export

```bash
cthemes export-slides report.slides.md -t elegant -o report.slides.pdf
```

- Requires deck Markdown with `<!-- deck ... -->` or `<!-- slide: ... -->`.
- Paper: **1440×810pt** (16:9), corresponding to a 1920×1080 design space.
- Page count equals deck page count; overflow is scaled by the platform.
- PDF-01…06 checks run automatically.

For a one-command path that also generates the deck, use `cthemes ppt report.md`. See [Slides and PPT](Slides-and-PPT).

## Batch export

```bash
# All Markdown files in a directory → HTML
cthemes export docs/ --format html -t light -d output/

# → PDF
cthemes export docs/ --format pdf -t elegant -d output/

# → both formats in one renderer/browser lifecycle
cthemes export docs/ --format html,pdf -t elegant -d output/

# Multiple explicit files
cthemes export a.md b.md c.md --format pdf -t dark -d output/
```

`--format html,pdf` shares one renderer and one Chromium launch, which is faster than two separate runs.

## Options

| Flag | Description |
|---|---|
| `-t, --theme` | Built-in name, registered name, or `.css` path |
| `-o, --output` | Output file path |
| `-d, --output-dir` | Output directory for batch export |
| `--format` | Batch: `html`, `pdf`, `html,pdf`; PDF: `A4`, `Letter`, `A3` |
| `--keep-fonts` | Always embed base64 math fonts |

## Math font optimization

When the Markdown source contains no math (`$$`, `$...$`, `\(..\)`, or `\begin{..}`), the exporter strips the inlined base64 KaTeX fonts from the HTML. A typical export drops from about 1.5 MB (~400k tokens) to about 57 KB (~15k tokens). This matters when an agent reads the exported artifact back.

- Math documents keep their fonts automatically.
- `--keep-fonts` forces full font embedding.
- Amounts such as `$1.5M` are not mistaken for formulas.

## Rendering pipeline

```text
Markdown
   │
   ▼
Puppeteer (headless Chromium)
   │
   ├─ local HTTP server serves @bytechain.cn/colamd/renderer (same origin, no CORS)
   ├─ createColaMDEditor({ editable: false })
   ├─ probe export API: applyTheme / setMarkdown / ensureAllPluginsRendered / buildExportHTML
   ├─ applyTheme(name, customCSS?)
   ├─ setMarkdown(content)
   ├─ ensureAllPluginsRendered()  ← Mermaid + KaTeX
   ├─ buildExportHTML({ title }) → standalone HTML
   └─ page.pdf()                 → PDF
```

If the installed renderer drifts from the expected API, export fails fast with the installed version and a fix command instead of a mysterious render error.

## PDF content checks

Both `export-pdf` and `export-slides` run PDF-01…06 automatically:

| Rule | Level | Requirement |
|---|---|---|
| PDF-01 | MUST | Parses, at least one page |
| PDF-02 | MUST | Uniform page size; slides must be 16:9 |
| PDF-03 | MUST | Slide pages equal deck pages |
| PDF-04 | SHOULD | No blank page |
| PDF-05 | SHOULD | Deck chrome title present |
| PDF-06 | SHOULD | No literal `<!-- deck` in text |

Check an existing PDF separately:

```bash
cthemes check-pdf output.pdf
cthemes check-pdf output.pdf -d deck.md
```

## Security and performance

- **SSRF guard** — protocol allowlist, private-address blocking, and per-hop redirect checks for remote sources and assets.
- **Input validation** — CSS files are checked for extension, size (1 MB maximum), and basic validity.
- **Async I/O** — non-blocking file operations for batch export.
- **Template cache** — LRU cache of up to 10 templates with a 30-minute TTL and mtime invalidation.
- **Resource cleanup** — Puppeteer pages and browsers are closed explicitly on success and failure.
- **Image handling** — DSH exports inline local images as data URLs; documents exported through the CLI keep standard Markdown image references resolved by the renderer.

## Exit behavior

- Success prints a summary (or one JSON line with `--json`).
- Contract or render failure exits non-zero; failures list only the failing rules.
- Do not re-run the same command with unchanged input after a contract failure. Fix the reported rule first.

---

**Related:** [Slides and PPT](Slides-and-PPT) · [CLI Reference](CLI-Reference) · [Troubleshooting](Troubleshooting)
