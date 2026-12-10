[English](CLI-Reference) | [简体中文](CLI-Reference-zh)

# CLI Reference

The package installs two equivalent commands: `colamd-themes` and the short alias `cthemes`. All examples below use `cthemes`.

## Command overview

| Command | Purpose |
|---|---|
| `from-url <url>` | Extract a theme from a live web page |
| `from-html <file>` | Extract a theme from a local HTML file (optional sibling `template.json`) |
| `from-docx <file>` | Extract a theme from a `.docx` document |
| `from-pdf <file>` | Extract a theme from a PDF document |
| `extract <source>` | Auto-detect local HTML / URL / DOCX / PDF and extract |
| `to-slides <input>` | Convert Markdown into slide-deck Markdown |
| `ppt <input>` | One-shot: deck Markdown + validation + 16:9 PDF + PDF checks |
| `export-slides <deck.md>` | Export an existing deck as a 16:9 slide PDF |
| `export-html <input.md>` | Export Markdown as standalone HTML |
| `export-pdf <input.md>` | Export Markdown as A4 / Letter / A3 PDF |
| `export <inputs...>` | Batch export files or a directory as HTML and/or PDF |
| `validate <file>` | Validate theme CSS or a slide deck |
| `check-pdf <file.pdf>` | Check paper size, pages, blank pages, and deck chrome |
| `check-fonts [theme]` | Check whether the fonts required by a theme are installed; omit the theme to check all available themes |
| `color-systems` | List the 15 built-in color systems |
| `list` | List generated themes |
| `set-theme <name>` | Set the default theme, register a custom CSS theme, or remove one |

## Extraction options

| Flag | Description |
|---|---|
| `-n, --name` | Theme name |
| `-o, --output` | Output CSS file path |
| `-d, --themes-dir` | Themes directory (default: `themes/`) |
| `-c, --color-system` | Force a specific color system |
| `-A, --auto-match` | Auto-match a color system from the extracted palette |
| `--force` | Write the CSS even when it fails the 2.8.3 contract (MUST / MUST_NOT) |
| `--ppt [style]` | Also emit `--slide-*` tokens; optional preset `serif` (default), `sans`, `mono` |

`--ppt` without a value keeps the preset auto-detected by the extractor (for `from-html` templates).

## Export options

| Flag | Description |
|---|---|
| `-t, --theme` | Built-in name, registered custom name, or `.css` file path |
| `-o, --output` | Output file path |
| `-d, --output-dir` | Output directory for batch export |
| `--format` | Batch: `html`, `pdf`, or a comma list such as `html,pdf`; PDF: `A4`, `Letter`, `A3` |
| `--keep-fonts` | Keep inlined base64 math fonts (default strips them when the source has no math) |

## `to-slides` options

| Flag | Description |
|---|---|
| `-o, --output` | Output `.md` path (default: `<input>.slides.md`) |
| `--deck-brand` | Deck footer brand text |
| `--deck-title` | Deck footer title (overrides frontmatter / first h1) |
| `--deck-meta` | Deck footer meta line (for example, a date) |
| `--deck-logo` | Deck footer logo path, relative to the output file |
| `--no-adapt` | Keep the source unchanged instead of fitting layout contracts |

## `ppt` options

| Flag | Description |
|---|---|
| `-t, --theme` | Theme name or CSS path |
| `-d, --output-dir` | Output directory (default: next to the input) |
| `--deck-brand` / `--deck-title` / `--deck-meta` / `--deck-logo` | Deck footer fields |
| `--no-adapt` | Keep the source unchanged |
| `--md-only` | Produce the deck Markdown only, skip the PDF |
| `--json` / `--verbose` | One-line JSON result / detail lines |

## Inspection options

| Flag | Description |
|---|---|
| `-d, --themes-dir` | Directory used by `list` |
| `-j, --json` | JSON output for `color-systems` |
| `-d, --deck` | Paired deck for `check-pdf` page-count and chrome checks |
| `--json` / `--verbose` | One-line JSON result / detail lines for `validate` and other producing commands |

## Theme management

```bash
# Set a built-in theme as the default
cthemes set-theme elegant --default

# Register a custom theme
cthemes set-theme my-brand --css themes/swiss-design.css

# Register and make it the default
cthemes set-theme my-brand --css themes/swiss-design.css --default

# Remove a custom registration
cthemes set-theme my-brand --remove
```

## Font checks

```bash
cthemes check-fonts
cthemes check-fonts elegant
cthemes check-fonts my-brand
cthemes check-fonts ./themes/vellum.css
```

The command reports missing font families. Installing fonts is optional; missing fonts fall back through the theme's font stack.

## Theme resolution

`-t, --theme` resolves in this order:

1. Registered custom name (via `set-theme --css`)
2. Built-in: `light`, `dark`, `elegant`, `newsprint`
3. Any `.css` file path on disk

Configuration is stored in `~/.colamd-themes/config.json`.

## Exit codes

| Code | Meaning |
|---|---|
| `0` | Success |
| `1` | Contract / validation failure, or input not found |
| `2` | Theme resolution failure |
| `3` | Render failure |
| `4` | Invalid input |
| `99` | Unexpected error |

## Output modes

- `--json` prints exactly one JSON line: `ok`, output paths, page counts, and `issues`.
- `--verbose` prints detail lines.
- Failures print only failing items in the form `[RULE] message`.
- Producing commands validate internally; do not run a second `validate` on the same artifact.

## Configuration and paths

| Path | Contents |
|---|---|
| `~/.colamd-themes/config.json` | Default theme and custom theme registry |
| `themes/` | Default output directory for extraction |
| `dist/` | Built CLI, renderer helpers, and DSH runtime |
| `mcp-server/dist/index.js` | MCP server entry point |

---

**Related:** [Getting Started](Getting-Started) · [Theme Extraction](Theme-Extraction) · [Exporting](Exporting)
