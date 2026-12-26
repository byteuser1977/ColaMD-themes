[English](Theme-Extraction) | [简体中文](Theme-Extraction-zh)

# Theme Extraction

Extraction turns an existing design source into a ColaMD **2.8.5 contract** CSS theme. Five source types are supported, plus an auto-detecting `extract` command.

## Source types

| Source | Command | What is read |
|---|---|---|
| Web page | `from-url <url>` | CSS rules, selector specificity, inline styles, computed palette |
| Local HTML | `from-html <file>` | A sibling `template.json` (optional) and `:root` custom properties |
| Word | `from-docx <file>` | H1–H6, tables, code blocks via mammoth |
| PDF | `from-pdf <file>` | Typography metadata via multi-layer heuristics |
| DESIGN.md | `from-design-md <file>` | YAML frontmatter tokens (`colors` / `typography` / `spacing` / `diagram`) plus prose |
| Any of the above | `extract <source>` | Detects by file extension or URL protocol |

## `from-url`

```bash
cthemes from-url "https://example.com" --name my-theme
```

The URL extractor:

- fetches the page with Axios;
- parses CSS with `css-tree` and resolves inline styles with specificity calculation;
- derives a coherent palette from the winner rules;
- applies an SSRF guard: protocol allowlist, private-address blocking, and per-hop redirect validation (at most three hops).

If the page uses web fonts that are not installed locally, the generated theme falls back to the CJK-safe stacks described in [Theme Contract](Theme-Contract).

## `from-html` and `template.json`

```bash
cthemes from-html templates/vellum/template.html -n vellum --ppt -o themes/vellum.css
```

A sibling `template.json` is authoritative when present:

```json
{
  "slug": "vellum",
  "tagline": "Warm editorial paper",
  "typography": {
    "display": "\"Fraunces\", \"Noto Serif SC\", serif",
    "body": "\"Source Sans 3\", \"Noto Sans SC\", sans-serif",
    "mono": "\"JetBrains Mono\", monospace",
    "serif_cn": "\"Noto Serif SC\", serif",
    "sans_cn": "\"Noto Sans SC\", sans-serif"
  },
  "scheme": "light",
  "density": "low",
  "formality": "high",
  "mood": ["quiet"]
}
```

| Field | Effect |
|---|---|
| `slug` / `tagline` | Theme name and description |
| `typography.display` / `body` / `mono` | Base font stacks |
| `typography.serif_cn` / `sans_cn` | CJK fallbacks |
| `scheme` | Light or dark slide palette |
| `density` | `low` or `high`; other values use the default slide spacing and page padding |
| `formality` | Reserved metadata field; currently does not affect slide tokens |
| `mood` | String array such as `["bold"]`, `["quiet"]`, or `["tech"]`; tunes the per-layout token ladder |

Colors come from the template's `:root` custom properties. Semantic token names match first; luminance and saturation heuristics are the fallback. The palette is sanitized to satisfy luminance ordering (SL-04) and contrast rules (CR-02).

## `from-docx` and `from-pdf`

```bash
cthemes from-docx report.docx --name corporate
cthemes from-pdf paper.pdf --name academic
```

- DOCX extraction uses mammoth and maps heading levels, table styles, and code blocks to theme variables. `mammoth` is a development dependency, so a globally installed CLI needs the package's dependencies installed in the current project (for example, `npm install` in a checkout) before `from-docx` or DOCX auto-detection can load it.
- PDF extraction uses layered heuristics on extracted text; it is intentionally conservative because PDFs carry less semantic style information than DOCX.

## Auto-detection

```bash
cthemes extract source.docx --name auto-theme
cthemes extract https://example.com --name auto-theme
cthemes extract templates/vellum/template.html --name auto-theme
```

`extract` routes by extension (`.html` / `.htm`, `.docx`, `.pdf`, `.md` as DESIGN.md) or by URL protocol.

## DESIGN.md sources

```bash
cthemes from-design-md design.md --name my-theme
cthemes export-design-md elegant -o elegant.design.md
```

A DESIGN.md file carries the 27 contract live variables in the YAML frontmatter `colors` / `typography` / `spacing` / `diagram` sections (`--pele-*` under `diagram`). `export-design-md` writes that file from any theme (built-in, registered custom, or `.css` path) and appends generated prose: overview, tone and usage guidance, a full token table, and the ColaMD 2.8 contract constraints. Importing carries every present token over verbatim so CSS → DESIGN.md → CSS is lossless; missing tokens fall back to ColaMD defaults with warnings, and low-contrast palettes report WCAG `CR-*` warnings. Invalid frontmatter, malformed YAML or a missing `colors` section fails with a readable error.

External style imports (`from-url` / `from-html` / `from-docx` / `from-pdf`, and `extract` for those sources) always pass through this bridge: the extracted style is converted to a sibling `<name>.design.md`, validated with `validateDesignMd` (`DESIGN-01`…`DESIGN-05`: YAML/shape, unsafe values, missing tokens, `pt` units, font stacks) and only then rendered to CSS from the DESIGN.md tokens. A `MUST` / `MUST_NOT` failure stops the extraction before any CSS is written. `cthemes validate <file.design.md>` validates a DESIGN.md standalone.

The repository ships a pre-generated DESIGN.md collection under `design-md/`: 60 contract themes in `design-md/themes/` and 12 built-in themes in `design-md/builtin/`, all passing `validateDesignMd` with 0 MUST / MUST_NOT. Regenerate with `npm run design:md`, validate with `npm run check:design`, and reverse-verify consistency with `npm run verify:design`.

### Reverse verification mechanism

```bash
npm run design:md          # regenerate design-md/ from every shipped theme CSS
npm run check:design       # validate every DESIGN.md against DESIGN-01…DESIGN-05
npm run verify:design      # reverse each DESIGN.md to CSS and check consistency
node scripts/verify-design-md.js --out .tmp/reversed --verbose
```

`scripts/verify-design-md.js` walks every `design-md/themes/<id>.design.md` and `design-md/builtin/<id>.design.md`, pairs it with its source CSS (`themes/<id>.css` or `themes/core/colamd-<id>.css`), and verifies:

1. **DESIGN.md compliance** — `validateDesignMd` reports 0 `MUST` / `MUST_NOT` (any violation marks the file invalid and stops the check).
2. **Reverse generation** — the DESIGN.md is imported with `designMdToThemeStyle` and rendered with `generateCss`, the same path as `from-design-md`.
3. **Live-token consistency** — `resolveLiveTokens(sourceCss)` and `resolveLiveTokens(reverseCss)` must match on all 27 live variables (0 token mismatches).
4. **CSS contract** — `validateThemeCss(reverseCss)` must report 0 `MUST` / `MUST_NOT` failures.

Optionally pass `--out <dir>` to write the reverse-generated CSS files to `<dir>/themes/<id>.css` and `<dir>/builtin/<id>.css`, and `--verbose` to print a per-file line (`27/27 live variables matched · contract passed`). The script exits with code `1` on any invalid DESIGN.md, token mismatch, or contract failure, and runs as part of `npm run check:all`.

Scope: this verifies token and contract consistency. DESIGN.md deliberately models only the 27 live variables, so the reverse CSS uses the standard generator template — theme-specific layout selectors, `colamd-allow` identity waivers, and `--slide-*` tokens are not encoded in DESIGN.md. Seed-palette contrast deviations surface as import warnings (`CR-*`) rather than contract failures.

## Slide token generation

Add `--ppt` to emit the `--slide-*` token section alongside the document theme:

```bash
cthemes from-url "https://example.com" --name my-brand --ppt sans
```

| Value | Preset |
|---|---|
| `--ppt` | Auto-detected by the extractor |
| `--ppt serif` | Magazine serif default |
| `--ppt sans` | Notion-like sans titles and centered cover |
| `--ppt mono` | Writer-like monospace titles |

When the source provides design hints (`--sz-*` scale and `template.json` mood / density / formality / scheme), the extractor emits a full set of page-type tokens: cover, section, and closing ladders derived from the template's own type scale, plus page title, KPI, quote, kicker, chrome, and page padding tuned by mood. Themes without design hints keep the brand-voice-only output (title font, mono font, title weight).

## Validation and `--force`

Extraction validates the generated CSS before writing. MUST/MUST_NOT violations raise `ThemeContractError` and no file is written.

```bash
# Deliberate paradigm deviation, after human review
cthemes from-url "https://example.com" --name my-theme --force
```

Use `--force` only for legitimate design-identity deviations (for example, a paper background that intentionally breaks a saturation guideline). Contract and mechanical rules (`CSS-*`, `SLIDE-*`, `SLIDES-*`) cannot be waived. Real contrast problems must be fixed by darkening text, not by forcing the write.

## Batch extraction

```bash
for dir in templates/*/; do
  name=$(basename "$dir")
  cthemes from-html "$dir/template.html" -n "$name" --ppt -o "themes/$name.css"
done
```

Run `cthemes validate` once over all generated files at the end. Parallel extraction is safe because each output is a separate file; keep the concurrency at five or fewer.

## Extraction options

| Flag | Description |
|---|---|
| `-n, --name` | Theme name |
| `-o, --output` | Output CSS path |
| `-d, --themes-dir` | Themes directory (default: `themes/`) |
| `-c, --color-system` | Force a color system |
| `-A, --auto-match` | Auto-match a color system |
| `--force` | Write despite contract failure |
| `--ppt [style]` | Emit slide tokens (`serif` / `sans` / `mono`) |

---

**Related:** [Theme Contract](Theme-Contract) · [Themes and Color Systems](Themes-and-Color-Systems) · [CLI Reference](CLI-Reference)
